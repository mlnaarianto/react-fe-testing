import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import { Navbar } from "../components/Navbar";
import { Sidebar } from "../components/Sidebar";
import { Footer } from "../components/Footer";

interface AppLayoutProps {
  user: {
    id: number;
    name?: string;
    email?: string;
    avatar?: string;
    roles?: string[];
  };
  logout: () => void;
  // 🟢 Ubah tipe children agar bisa menerima fungsi (Render Prop)
  children: React.ReactNode | ((toggleSidebar: () => void) => React.ReactNode);
  onSearchChange?: (query: string) => void;
}

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/cars": "Mobil",
  "/car-add": "Tambah Mobil",
  "/history": "Riwayat",
  "/profile": "Profil Saya",
  "/chat": "Chat",
  "/notifications": "Notifikasi",
  "/driver-bookings": "Tugas Penugasan",
  "/rentals-bookings": "Kelola Pesanan & Driver",
  "/rental-application": "Pengajuan Perental",
};

const resolvePageTitle = (pathname: string): string => {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (/^\/cars\/[^/]+\/book$/.test(pathname)) return "Pemesanan Mobil";
  if (/^\/cars\/[^/]+\/edit$/.test(pathname)) return "Edit Mobil";
  if (/^\/cars\/[^/]+$/.test(pathname)) return "Detail Mobil";
  return "Dashboard";
};

export const AppLayout: React.FC<AppLayoutProps> = ({
  user,
  logout,
  children,
  onSearchChange,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();
  
  const isChatPage = location.pathname.startsWith("/chat");

  useEffect(() => {
    const page = resolvePageTitle(location.pathname);
    document.title = `Rental Mobil - ${page}`;
  }, [location.pathname]);

  useEffect(() => {
    if (user?.name) {
      const params = new URLSearchParams(window.location.search);
      const isJustLoggedIn = params.get("welcome") === "true";
      const hasShownWelcome = sessionStorage.getItem("welcomed_this_session");

      if (isJustLoggedIn || !hasShownWelcome) {
        Swal.fire({
          icon: "success",
          title: `Selamat Datang, ${user.name}!`,
          text: "Senang melihatmu kembali di RentalCar. Selamat beraktivitas!",
          timer: 2500,
          showConfirmButton: false,
          timerProgressBar: true,
        });

        sessionStorage.setItem("welcomed_this_session", "true");

        if (isJustLoggedIn) {
          window.history.replaceState({}, "", window.location.pathname);
        }
      }
    }
  }, [user]);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {!isChatPage && (
          <Navbar
            user={user}
            onToggleSidebar={toggleSidebar}
            logout={logout}
            onSearchChange={onSearchChange}
          />
        )}

        <main
          className={
            isChatPage
              ? "flex-1 w-full h-[100dvh] overflow-hidden"
              : "flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8"
          }
        >
          {/* 🟢 Render children sebagai fungsi jika bertipe fungsi */}
          {typeof children === "function" ? children(toggleSidebar) : children}
        </main>

        {!isChatPage && <Footer />}
      </div>
    </div>
  );
};

export default AppLayout;