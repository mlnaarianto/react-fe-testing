// src/lib/tokenStorage.ts

const K_ACCESS = 'access_token';
const K_REFRESH = 'refresh_token';
const K_EXPIRES_AT = 'expires_at';

/**
 * Penyimpanan token web. Fase 1 pakai sessionStorage.
 * Semua akses storage cukup lewat file ini, supaya Fase 2
 * (refresh token ke cookie httpOnly, access token di memory)
 * hanya mengubah satu file.
 *
 * Padanan 1:1 dengan TokenStorage di Flutter.
 */
export const tokenStorage = {
  /**
   * Simpan pasangan token.
   * expiresIn dalam detik (sesuai respons backend).
   * expires_at disimpan sebagai epoch milidetik.
   */
  save(params: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }): void {
    const expiresAt = Date.now() + params.expiresIn * 1000;
    try {
      sessionStorage.setItem(K_ACCESS, params.accessToken);
      sessionStorage.setItem(K_REFRESH, params.refreshToken);
      sessionStorage.setItem(K_EXPIRES_AT, String(expiresAt));
    } catch (e) {
      console.error('Gagal menyimpan token:', e);
    }
  },

  readAccess(): string | null {
    try {
      return sessionStorage.getItem(K_ACCESS);
    } catch {
      return null;
    }
  },

  readRefresh(): string | null {
    try {
      return sessionStorage.getItem(K_REFRESH);
    } catch {
      return null;
    }
  },

  /** Waktu kedaluwarsa access token (epoch ms), atau null kalau belum ada. */
  readExpiresAt(): number | null {
    try {
      const raw = sessionStorage.getItem(K_EXPIRES_AT);
      if (raw === null) return null;
      const ms = Number(raw);
      return Number.isFinite(ms) ? ms : null;
    } catch {
      return null;
    }
  },

  /** Ada sesi kalau refresh token tersimpan. */
  hasSession(): boolean {
    const refresh = tokenStorage.readRefresh();
    return refresh !== null && refresh !== '';
  },

  /** Hapus semua token (logout / sesi berakhir) + sisa implementasi lama. */
  clear(): void {
    try {
      sessionStorage.removeItem(K_ACCESS);
      sessionStorage.removeItem(K_REFRESH);
      sessionStorage.removeItem(K_EXPIRES_AT);
      localStorage.removeItem('auth_token'); // sisa implementasi lama
    } catch (e) {
      console.error('Gagal menghapus token:', e);
    }
  },
};

/**
 * Ambil token dari URL hash (hasil redirect login Google),
 * simpan, lalu hapus hash dari address bar.
 *
 * Contoh hash: #access_token=...&refresh_token=...&expires_in=900
 *
 * Mengembalikan true kalau token berhasil ditangkap.
 * Kalau hash kosong atau bukan milik kita (mis. #success lama),
 * fungsi tidak menyentuh apa pun dan mengembalikan false.
 */
export function captureTokensFromHash(): boolean {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return false;

  const params = new URLSearchParams(hash);
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const expiresIn = Number(params.get('expires_in'));

  if (
    !accessToken ||
    !refreshToken ||
    !Number.isFinite(expiresIn) ||
    expiresIn <= 0
  ) {
    return false;
  }

  tokenStorage.save({ accessToken, refreshToken, expiresIn });

  // Hapus hash dari URL, pertahankan pathname dan query
  window.history.replaceState(
    null,
    '',
    window.location.pathname + window.location.search
  );

  return true;
}