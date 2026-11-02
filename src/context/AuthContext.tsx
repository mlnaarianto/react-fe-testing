import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import api, { API_URL, setSessionExpiredHandler } from "../lib/axios";
import { tokenStorage } from "../lib/tokenStorage";
import { requestForToken, removeFcmToken } from "../lib/firebase";

interface User {
  id: number;
  name: string;
  email: string;
  avatar: string;
  login_type?: string;
  roles?: string[];
  permissions?: string[];
  created_at: string;
}

interface AuthResponse {
  status: string;
  data?: User;
  message?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
  loginWithGoogle: () => void;
  logout: () => Promise<void>;
  fetchUser: () => Promise<boolean>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = async (): Promise<boolean> => {
    // Tidak ada sesi lokal: tidak perlu memanggil API sama sekali.
    if (!tokenStorage.hasSession()) {
      setUser(null);
      setLoading(false);
      return false;
    }

    try {
      setError(null);
      const response = await api.get<AuthResponse>("/api/user");

      if (response.data.status === "success" && response.data.data) {
        setUser(response.data.data);

        // Fire and forget supaya tidak memperlambat fetchUser.
        requestForToken().catch((err) =>
          console.error("requestForToken gagal:", err)
        );

        return true;
      }

      setUser(null);
      return false;
    } catch (err: any) {
      console.error("Fetch user error:", err);
      setUser(null);
      if (err.response?.status !== 401) {
        setError(err.message || "Failed to fetch user");
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = () => {
    // Route OAuth ada di routes/web.php, jadi tanpa prefix "/api".
    window.location.href = `${API_URL}/auth/google`;
  };

  const logout = async () => {
    setLoading(true);

    // Wajib sebelum /api/logout (butuh Authorization yang masih valid).
    // Dibungkus sendiri supaya kegagalannya tidak menghentikan logout.
    try {
      await removeFcmToken();
    } catch (err) {
      console.error("removeFcmToken gagal:", err);
    }

    try {
      await api.post("/api/logout");
    } catch (err: any) {
      // Server gagal dihubungi pun, sesi lokal tetap harus dibersihkan.
      console.error("Logout error:", err);
    } finally {
      tokenStorage.clear();
      sessionStorage.removeItem("welcomed_this_session");
      setUser(null);
      setLoading(false);
      window.location.href = "/login";
    }
  };

  // Pasang handler sesi berakhir (dipicu axios saat refresh membalas 401).
  // Harus di atas initAuth supaya sudah terpasang sebelum fetchUser jalan.
  // removeFcmToken sengaja tidak dipanggil: butuh Authorization valid,
  // sedangkan sesinya sudah mati. Echo disconnect ditambah di Commit 10.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      tokenStorage.clear();
      sessionStorage.removeItem("welcomed_this_session");
      setUser(null);
      setLoading(false);
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  // Cek autentikasi sekali saja untuk seluruh aplikasi.
  // Token dari redirect Google sudah ditangkap di main.tsx.
  useEffect(() => {
    const initAuth = async () => {
      const hash = window.location.hash;
      const params = new URLSearchParams(window.location.search);
      const loginSuccess =
        hash === "#success" || params.get("login") === "success";
      const loginError = params.get("error");

      if (loginError) {
        setError(decodeURIComponent(loginError));
        window.history.replaceState({}, "", "/login");
        setLoading(false);
        return;
      }

      // Blok #success dihapus di Commit 9.
      if (loginSuccess) {
        window.history.replaceState({}, "", "/dashboard");
      }

      await fetchUser();
    };

    initAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        loginWithGoogle,
        logout,
        fetchUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  }
  return ctx;
}