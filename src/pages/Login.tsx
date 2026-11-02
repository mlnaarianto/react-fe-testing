import React, { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../hooks/useAuth";

const Login: React.FC = () => {
  const { user, loading, loginWithGoogle } = useAuth();

  // 🟢 Tambahan: Set judul tab khusus untuk halaman Login
  useEffect(() => {
    document.title = "Rental Mobil - Login";
  }, []);

  // ---------- Dark mode state ----------
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("theme");
    if (stored === "dark") return true;
    if (stored === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);

  // ---------- Redirect kalau sudah login ----------
  useEffect(() => {
    if (user) {
      window.location.href = "/dashboard";
    }
  }, [user]);

  // ---------- Tangani ?error=... dari backend ----------
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error")) {
      const errorMsg = decodeURIComponent(params.get("error") || "Terjadi kesalahan");
      Swal.fire({
        icon: "error",
        title: "Login Gagal",
        text: errorMsg,
        confirmButtonColor: "#2563EB",
      });
      window.history.replaceState({}, "", "/login");
    }
  }, []);

  const handleGoogleLogin = () => {
    Swal.fire({
      title: "Menghubungkan ke Google",
      text: "Mohon tunggu sebentar...",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });
    loginWithGoogle();
  };

  // ---------- Loading screen ----------
  if (loading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] dark:bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB]"></div>
          <p className="text-gray-500 dark:text-slate-400 font-medium">Memuat...</p>
        </div>
      </div>
    );
  }

  // ---------- Neon grid background (light & dark) ----------
  const gridStyle: React.CSSProperties = dark
    ? {
        backgroundColor: "#020617",
        backgroundImage: `
          linear-gradient(to right, rgba(37, 99, 235, 0.15) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(37, 99, 235, 0.15) 1px, transparent 1px),
          radial-gradient(circle at 0% 0%, rgba(37, 99, 235, 0.25) 0%, transparent 50%),
          radial-gradient(circle at 100% 100%, rgba(249, 115, 22, 0.20) 0%, transparent 50%)
        `,
        backgroundSize: "40px 40px, 40px 40px, 100vw 100vh, 100vw 100vh",
        backgroundAttachment: "fixed",
      }
    : {
        backgroundColor: "#f8fafc",
        backgroundImage: `
          linear-gradient(to right, rgba(37, 99, 235, 0.08) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(37, 99, 235, 0.08) 1px, transparent 1px)
        `,
        backgroundSize: "40px 40px",
        backgroundAttachment: "fixed",
      };

  return (
    <div className="flex min-h-screen bg-white dark:bg-slate-900 selection:bg-[#2563EB] selection:text-white">

      {/* ================= KIRI: Branding ================= */}
      <div
        className="hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden border-r border-slate-200/70 dark:border-slate-800"
        style={gridStyle}
      >
        {/* Glow tengah */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-blue-100/40 dark:bg-blue-900/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Radar rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-slate-200/80 dark:border-slate-800/80"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full border border-slate-200/80 dark:border-slate-800/80"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] rounded-full border border-blue-100 dark:border-blue-900/50"></div>

        <div className="relative z-10 px-12 xl:px-20 py-16 flex flex-col justify-between w-full min-h-screen">

          {/* Top: Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.76l.12.34V17z" />
                <circle cx="7.5" cy="14.5" r="1.5" />
                <circle cx="16.5" cy="14.5" r="1.5" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-xl font-black tracking-tight text-[#1E293B] dark:text-white">
                RentalCar
              </span>
              <span className="text-[10px] text-gray-500 dark:text-slate-400 mt-1 font-medium tracking-wide uppercase">
                Layanan Rental Mobil
              </span>
            </div>
          </div>

          {/* Center: Hero + Features */}
          <div className="text-center my-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900 text-[#2563EB] dark:text-blue-400 text-xs font-semibold mb-6">
              <span className="w-2 h-2 rounded-full bg-[#F97316]"></span>
              Layanan Rental Mobil Terpercaya
            </div>

            <h1 className="text-3xl xl:text-5xl font-extrabold tracking-tight text-[#1E293B] dark:text-white mb-4 leading-tight">
              Selamat Datang
            </h1>

            <p className="text-gray-500 dark:text-slate-400 text-base max-w-sm mx-auto leading-relaxed">
              Masuk untuk mulai menyewa mobil impianmu dengan mudah, cepat, dan aman kapan saja serta di
              mana saja. Cukup klik tombol masuk di sudut kanan atas untuk mulai.
            </p>

            {/* Feature badges */}
            <div className="mt-10 inline-flex flex-wrap justify-center items-center gap-4 bg-white/80 dark:bg-slate-900/60 backdrop-blur px-6 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-50 dark:bg-orange-950/40 rounded-full text-[#F97316]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#1E293B] dark:text-white">Aman</h4>
                  <p className="text-[10px] text-gray-400">Terverifikasi</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-50 dark:bg-orange-950/40 rounded-full text-[#F97316]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#1E293B] dark:text-white">Cepat</h4>
                  <p className="text-[10px] text-gray-400">Booking instan</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-50 dark:bg-orange-950/40 rounded-full text-[#F97316]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <div className="text-left">
                  <h4 className="text-xs font-bold text-[#1E293B] dark:text-white">24/7</h4>
                  <p className="text-[10px] text-gray-400">Dukungan penuh</p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: status keamanan */}
          <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-slate-400 uppercase tracking-wider font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-green-400 animate-pulse"></span>
            Sistem Otentikasi Aman &amp; Terenkripsi
          </div>
        </div>
      </div>

      {/* ================= KANAN: Login ================= */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-6 sm:px-12 xl:px-20 bg-white dark:bg-slate-900 relative">

        {/* Top actions: toggle tema */}
        <div className="absolute top-8 right-8 sm:right-12 xl:right-20 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setDark(!dark)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            title="Ganti Tema"
          >
            {dark ? (
              /* Sun icon */
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" />
              </svg>
            ) : (
              /* Moon icon */
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path
                  fillRule="evenodd"
                  d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </button>
        </div>

        <div className="max-w-md w-full mx-auto">

          {/* Mobile-only logo */}
          <div className="flex lg:hidden items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.76l.12.34V17z" />
                <circle cx="7.5" cy="14.5" r="1.5" />
                <circle cx="16.5" cy="14.5" r="1.5" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg font-black tracking-tight text-[#1E293B] dark:text-white">
                RentalCar
              </span>
              <span className="text-[10px] text-gray-500 dark:text-slate-400 mt-1 font-medium tracking-wide uppercase">
                Layanan Rental Mobil
              </span>
            </div>
          </div>

          {/* Heading + deskripsi */}
          <div className="mb-10">
            <h2 className="text-3xl font-bold text-[#1E293B] dark:text-white mb-2 tracking-tight">
              Mulai Perjalananmu
            </h2>
            <p className="text-gray-500 dark:text-slate-400 text-sm leading-relaxed">
              Akses dashboard penyewaan mobil dengan akun Google kamu secara instan dan aman.
            </p>
          </div>

          {/* Tombol Google */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex justify-center items-center gap-2.5 py-3.5 px-4 rounded-lg text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1d4ed8] focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 transition-colors shadow-md shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="bg-white p-1 rounded-sm">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            </div>
            <span>{loading ? "Memproses..." : "Masuk dengan Google"}</span>
          </button>

          {/* Syarat & ketentuan */}
          <p className="mt-6 text-center text-[11px] text-gray-400 dark:text-slate-500 leading-relaxed">
            Dengan masuk, kamu menyetujui Syarat &amp; Ketentuan serta Kebijakan Privasi RentalCar.
          </p>
        </div>

        {/* Footer */}
        <div className="absolute bottom-8 left-0 right-0 text-center lg:text-right lg:pr-12 xl:pr-20 px-6">
          <p className="text-xs text-gray-400 dark:text-slate-500">
            &copy; {new Date().getFullYear()} RentalCar. Dibangun dengan Laravel, React, &amp; Tailwind CSS.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;