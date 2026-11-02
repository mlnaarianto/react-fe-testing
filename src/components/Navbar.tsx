import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiMenu,
  FiBell,
  FiLogOut,
  FiUser,
  FiChevronDown,
  FiSearch,
  FiX,
  FiAward,
  FiSun,
  FiMoon,
} from "react-icons/fi";
import api from "../lib/axios";
import echo from "../lib/echo";

interface NavbarProps {
  user: {
    id: number;
    name?: string;
    email?: string;
    avatar?: string;
    roles?: string[];
  };
  onToggleSidebar: () => void;
  logout: () => void;
  onSearchChange?: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onToggleSidebar,
  logout,
  onSearchChange,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [imgError, setImgError] = useState(false);

  // ---------- Dark mode toggle ----------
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

  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const showSearch =
    location.pathname === "/dashboard" || location.pathname === "/cars";

  const checkNotificationStatus = async () => {
    try {
      const response = await api.get("/api/notifications");
      const notifications = response.data.data || [];
      const hasUnread = notifications.some((n: any) => n.is_read === false);
      setHasNewNotifications(hasUnread);
    } catch (_) {
      /* ignore */
    }
  };

  useEffect(() => {
    checkNotificationStatus();
  }, [location.pathname]);

  useEffect(() => {
    if (!user?.id) return;
    const channelName = `notifications.${user.id}`;
    echo.private(channelName).listen(".notification.created", () => {
      setHasNewNotifications(true);
    });
    return () => {
      echo.leave(channelName);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!showSearch && searchQuery) {
      setSearchQuery("");
      if (onSearchChange) onSearchChange("");
    }
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (onSearchChange) onSearchChange(value);
  };

  const clearSearch = () => {
    setSearchQuery("");
    if (onSearchChange) onSearchChange("");
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "super admin":
        return "bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/50";
      case "perental":
        return "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/50";
      case "driver":
        return "bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-900/50";
      default:
        return "bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-900/50";
    }
  };

  return (
    <header className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl shadow-sm sticky top-0 z-20 border-b border-slate-200/60 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* Left */}
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleSidebar}
              className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all focus:outline-none"
              title="Toggle Sidebar"
            >
              <FiMenu className="h-5 w-5" />
            </button>
            <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white md:hidden">
              RentalCar
            </span>
          </div>

          {/* Search */}
          {showSearch && (
            <div className="flex-1 max-w-md hidden sm:block">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                  <FiSearch className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchInput}
                  placeholder="Cari nama mobil, merek, atau pemilik..."
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 transition-all text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                />
                {searchQuery && (
                  <button
                    onClick={clearSearch}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  >
                    <FiX className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Right */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle (di samping notifikasi) */}
            <button
              onClick={() => setDark(!dark)}
              className="p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all"
              title="Ganti Tema"
            >
              {dark ? <FiSun className="h-5 w-5" /> : <FiMoon className="h-5 w-5" />}
            </button>

            {/* Notifikasi */}
            <Link
              to="/notifications"
              onClick={() => setHasNewNotifications(false)}
              className="relative p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all flex items-center justify-center"
              title="Notifikasi"
            >
              <FiBell className="h-5 w-5" />
              {hasNewNotifications && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white dark:border-slate-900"></span>
                </span>
              )}
            </Link>

            {/* Profile */}
            <div
              className="relative pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800"
              ref={dropdownRef}
            >
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-3 focus:outline-none group py-1 rounded-xl px-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all"
              >
                <div className="relative">
                  {user.avatar && !imgError ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      onError={() => setImgError(true)}
                      className="w-9 h-9 rounded-full object-cover border-2 border-[#2563EB] dark:border-blue-500"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-gradient-to-r from-[#2563EB] to-indigo-600 flex items-center justify-center text-white font-semibold shadow-sm">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-green-500 rounded-full border-2 border-white dark:border-slate-900"></span>
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500">Online</p>
                </div>
                <FiChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform duration-300 hidden md:block ${
                    dropdownOpen ? "rotate-180 text-[#2563EB]" : ""
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 transform origin-top-right transition-all">
                  <div className="px-4 py-3 mx-2 bg-slate-50/80 dark:bg-slate-800/60 rounded-xl mb-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-sm font-bold text-slate-800 dark:text-white truncate">
                        {user.name}
                      </p>
                      <div className="flex flex-shrink-0 gap-1">
                        {user.roles && user.roles.length > 0 ? (
                          user.roles.map((role, index) => (
                            <span
                              key={index}
                              className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${getRoleBadgeColor(role)}`}
                            >
                              {role}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-md">
                            No Role
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </p>
                  </div>

                  <div className="px-2 py-1 space-y-0.5">
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-[#2563EB] dark:hover:text-blue-400 rounded-xl transition-all font-medium group"
                    >
                      <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/50 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                        <FiUser className="h-4 w-4" />
                      </span>
                      Profil Saya
                    </Link>

                    <Link
                      to="/rental-application"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-[#2563EB] dark:hover:text-blue-400 rounded-xl transition-all font-medium group"
                    >
                      <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/50 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                        <FiAward className="h-4 w-4" />
                      </span>
                      Pengajuan Perental
                    </Link>
                  </div>

                  <div className="border-t border-slate-200 dark:border-slate-800 my-1.5 mx-2"></div>

                  <div className="px-2">
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all font-medium group"
                    >
                      <span className="p-2 rounded-lg bg-red-100/60 dark:bg-red-950/50 text-red-500 dark:text-red-400 group-hover:bg-red-100 dark:group-hover:bg-red-900/50 transition-colors">
                        <FiLogOut className="h-4 w-4" />
                      </span>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile search */}
        {showSearch && (
          <div className="pb-3 pt-1 sm:hidden">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                <FiSearch className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchInput}
                placeholder="Cari nama mobil, merek, atau pemilik..."
                className="w-full pl-10 pr-10 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 dark:text-slate-500"
                >
                  <FiX className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;