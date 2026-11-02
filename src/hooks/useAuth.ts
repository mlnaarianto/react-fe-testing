import { useState, useEffect } from "react";
import api, { API_URL } from "../lib/axios";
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

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUser = async () => {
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
    try {
      setLoading(true);

      // Wajib sebelum /api/logout, karena butuh Authorization yang masih valid.
      await removeFcmToken();

      await api.post("/api/logout");
      tokenStorage.clear(); // hapus token lokal setelah logout berhasil
      sessionStorage.removeItem("welcomed_this_session");
      setUser(null);
      window.location.href = "/login";
    } catch (err: any) {
      console.error("Logout error:", err);
      setError(err.message || "Failed to logout");
    } finally {
      setLoading(false);
    }
  };

  // Cek autentikasi sekali saat mount.
  // Token dari redirect Google sudah ditangkap di main.tsx
  // (captureTokensFromHash) sebelum render.
  useEffect(() => {
    const initAuth = async () => {
      const hash = window.location.hash;
      const params = new URLSearchParams(window.location.search);
      const loginSuccess = hash === "#success" || params.get("login") === "success";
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

  return {
    user,
    loading,
    error,
    loginWithGoogle,
    logout,
    fetchUser,
    isAuthenticated: !!user,
  };
};