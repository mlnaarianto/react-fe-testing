import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiUser,
  FiX,
  FiHome,
  FiTruck,
  FiClock,
  FiClipboard,
  FiNavigation,
  FiMessageSquare,
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/axios";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const normalizeRole = (value: string) =>
  value.toLowerCase().replace(/[\s_]+/g, "");

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { user } = useAuth();

  const isActive = (path: string) => location.pathname === path;

  const userRolesArr = Array.isArray(user?.roles)
    ? user.roles.map((r: string) => normalizeRole(r))
    : [];

  const isDriver = userRolesArr.includes("driver");
  const isPerental = userRolesArr.includes("perental");
  const isSuperAdmin = userRolesArr.includes("superadmin");

  const userEmail = user?.email || "";
  const uniqueChatId = `room_user_${userEmail.replace(/[^a-zA-Z0-9]/g, "_")}`;

  const [supportAgentId, setSupportAgentId] = useState<string | null>(null);
  const [supportAgentAvatar, setSupportAgentAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    const fetchSupportAgent = async () => {
      try {
        const res = await api.get("/api/support-agent");
        const agent = res.data?.data;
        if (!cancelled && agent?.id) {
          setSupportAgentId(String(agent.id));
          setSupportAgentAvatar(agent.avatar_url ?? null);
        }
      } catch {
        /* fallback */
      }
    };

    fetchSupportAgent();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const adminChatHref =
    `/chat?room=${uniqueChatId}` +
    `&receiver_id=${supportAgentId ?? "1"}` +
    `&name=${encodeURIComponent("Admin Rental (CS)")}` +
    (supportAgentAvatar
      ? `&avatar=${encodeURIComponent(supportAgentAvatar)}`
      : "");

  // ---- styling helpers ----
  const navItem =
    "group flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200";
  const navActive =
    "bg-[#2563EB] text-white shadow-lg shadow-blue-500/25";
  const navInactive =
    "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100";

  const iconWrap = "flex items-center justify-center w-8 h-8 rounded-lg transition-colors";
  const iconWrapActive = "bg-white/20 text-white";
  const iconWrapInactive =
    "bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:bg-slate-200 dark:group-hover:bg-slate-700 group-hover:text-slate-700 dark:group-hover:text-slate-200";

  const section = "px-4 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest";

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 dark:bg-black/70 z-30 md:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out ${isOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden md:border-none"
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200/80 dark:border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.22.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.76l.12.34V17z" />
                  <circle cx="7.5" cy="14.5" r="1.5" />
                  <circle cx="16.5" cy="14.5" r="1.5" />
                </svg>
              </div>
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                RentalCar
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg md:hidden cursor-pointer transition-colors"
            >
              <FiX className="h-5 w-5" />
            </button>
          </div>

          {/* Nav */}
          <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
            <Link
              to="/dashboard"
              onClick={onClose}
              className={`${navItem} ${isActive("/dashboard") ? navActive : navInactive}`}
            >
              <span className={`${iconWrap} ${isActive("/dashboard") ? iconWrapActive : iconWrapInactive}`}>
                <FiHome className="w-4 h-4" />
              </span>
              Dashboard
            </Link>

            <Link
              to="/cars"
              onClick={onClose}
              className={`${navItem} ${isActive("/cars") ? navActive : navInactive}`}
            >
              <span className={`${iconWrap} ${isActive("/cars") ? iconWrapActive : iconWrapInactive}`}>
                <FiTruck className="w-4 h-4" />
              </span>
              Mobil
            </Link>

            <Link
              to="/history"
              onClick={onClose}
              className={`${navItem} ${isActive("/history") ? navActive : navInactive}`}
            >
              <span className={`${iconWrap} ${isActive("/history") ? iconWrapActive : iconWrapInactive}`}>
                <FiClock className="w-4 h-4" />
              </span>
              Riwayat
            </Link>

            {/* Bantuan */}
            <div className="pt-5 pb-2">
              <p className={section}>Bantuan</p>
            </div>

            <Link
              to={adminChatHref}
              onClick={onClose}
              className={`${navItem} ${location.pathname.startsWith("/chat") ? navActive : navInactive
                }`}
            >
              <span className={`${iconWrap} ${location.pathname.startsWith("/chat") ? iconWrapActive : iconWrapInactive
                }`}>
                <FiMessageSquare className="w-4 h-4" />
              </span>
              Chat Admin (CS)
            </Link>
            
            {/* Driver */}
            {isDriver && (
              <>
                <div className="pt-5 pb-2">
                  <p className={section}>Menu Driver</p>
                </div>
                <Link
                  to="/driver-bookings"
                  onClick={onClose}
                  className={`${navItem} ${navInactive}`}
                >
                  <span className={`${iconWrap} ${iconWrapInactive}`}>
                    <FiNavigation className="w-4 h-4" />
                  </span>
                  Tugas Penugasan
                </Link>
              </>
            )}

            {/* Manajemen */}
            {(isPerental || isSuperAdmin) && (
              <>
                <div className="pt-5 pb-2">
                  <p className={section}>Manajemen Rental</p>
                </div>
                <Link
                  to="/rentals-bookings"
                  onClick={onClose}
                  className={`${navItem} ${navInactive}`}
                >
                  <span className={`${iconWrap} ${iconWrapInactive}`}>
                    <FiClipboard className="w-4 h-4" />
                  </span>
                  Kelola Pesanan &amp; Driver
                </Link>
              </>
            )}
          </nav>

          {/* Profile */}
          <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 flex-shrink-0">
            <Link
              to="/profile"
              onClick={onClose}
              className={`${navItem} ${isActive("/profile") ? navActive : navInactive}`}
            >
              <span className={`${iconWrap} ${isActive("/profile") ? iconWrapActive : iconWrapInactive}`}>
                <FiUser className="w-4 h-4" />
              </span>
              Profil Saya
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;