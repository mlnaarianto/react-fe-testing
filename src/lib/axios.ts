import axios, { type InternalAxiosRequestConfig } from 'axios';
import { tokenStorage } from './tokenStorage';

export const API_URL: string = import.meta.env.VITE_API_URL;

const REFRESH_MARGIN_MS = 30_000; // refresh kalau sisa umur < 30 detik

const defaultHeaders = {
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
};

const api = axios.create({
  baseURL: API_URL,
  headers: defaultHeaders,
});

// Instance terpisah TANPA interceptor, khusus panggilan refresh.
// Mencegah loop: refresh yang kena 401 tidak memicu refresh lagi.
const bare = axios.create({
  baseURL: API_URL,
  headers: defaultHeaders,
});

type RefreshResult = 'success' | 'sessionExpired' | 'temporaryFailure';
type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// ---- Handler sesi berakhir (dipasang dari AuthContext) ----
type SessionExpiredHandler = () => void | Promise<void>;

let sessionExpiredHandler: SessionExpiredHandler | null = null;
let handlingSessionExpired = false; // guard anti-ganda

export function setSessionExpiredHandler(
  handler: SessionExpiredHandler | null
): void {
  sessionExpiredHandler = handler;
}

async function notifySessionExpired(): Promise<void> {
  if (handlingSessionExpired) return;
  handlingSessionExpired = true;
  try {
    await sessionExpiredHandler?.();
  } catch (e) {
    console.error('onSessionExpired gagal:', e);
  } finally {
    handlingSessionExpired = false;
  }
}

let refreshing: Promise<RefreshResult> | null = null;

async function doRefresh(): Promise<RefreshResult> {
  const refreshToken = tokenStorage.readRefresh();
  // Tidak ada sesi (mis. sudah logout): tidak perlu memicu handler lagi.
  if (!refreshToken) return 'sessionExpired';

  try {
    const res = await bare.post('/api/auth/refresh', null, {
      headers: { Authorization: `Bearer ${refreshToken}` },
      timeout: 15000,
    });

    tokenStorage.save({
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      expiresIn: Number(res.data.expires_in),
    });
    return 'success';
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      // Satu-satunya tempat handler dipicu: refresh token mati.
      await notifySessionExpired();
      return 'sessionExpired';
    }
    return 'temporaryFailure'; // jaringan putus, timeout, 5xx: jangan logout
  }
}

/** Satu refresh bersama: request paralel menunggu Promise yang sama. */
function refreshOnce(): Promise<RefreshResult> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// Request interceptor: refresh proaktif + pasang Bearer
api.interceptors.request.use(
  async (config) => {
    const expiresAt = tokenStorage.readExpiresAt();

    if (expiresAt !== null && Date.now() > expiresAt - REFRESH_MARGIN_MS) {
      // Kalau gagal sementara, tetap kirim dengan token lama.
      // Kalau sesi mati, handler sudah dipanggil dari doRefresh.
      await refreshOnce();
    }

    const token = tokenStorage.readAccess();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: refresh reaktif saat 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const original = error.config as RetriableConfig | undefined;

    if (status !== 401 || !original || original._retried) {
      return Promise.reject(error);
    }

    original._retried = true;
    const result = await refreshOnce();

    if (result === 'success') {
      original.headers.Authorization = `Bearer ${tokenStorage.readAccess()}`;
      return api(original); // ulang sekali
    }

    // sessionExpired: handler sudah dipanggil di doRefresh.
    // temporaryFailure: jangan logout. Keduanya: teruskan error aslinya.
    return Promise.reject(error);
  }
);

export default api;