import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  FiBell, 
  FiAlertCircle, 
  FiRefreshCw, 
  FiBookmark, 
  FiDollarSign, 
  FiMapPin, 
  FiXCircle, 
  FiClock, 
  FiBellOff,
  FiTrash2,
  FiTrash,
  FiArrowLeft
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import echo from "../lib/echo";

export const NotificationPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate(); // 🟢 Tambahan untuk tombol kembali

  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // State untuk modal konfirmasi "Hapus Semua"
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  // State id notifikasi yang sedang dalam proses hapus
  const [deletingIds, setDeletingIds] = useState<Set<number | string>>(new Set());

  // Ambil data notifikasi dari API backend
  const fetchNotifications = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.get("/api/notifications");
      if (response.data.status === "success" || response.data.data) {
        setNotifications(response.data.data || []);
      } else {
        setErrorMessage("Gagal memuat notifikasi.");
      }
    } catch (err: any) {
      console.error("Gagal mengambil notifikasi:", err);
      setErrorMessage(err.response?.data?.message || `Terjadi kesalahan koneksi: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Tandai sudah dibaca otomatis saat halaman dibuka
  const markNotificationsAsRead = async () => {
    try {
      await api.post("/api/notifications/read-all");
    } catch (_) {
      // Abaikan error jika gagal agar tidak mengganggu UI
    }
  };

  // Hapus satu notifikasi (optimistic update, rollback kalau gagal)
  const deleteSingleNotification = async (notifId: number | string) => {
    const targetIndex = notifications.findIndex((n) => n.id === notifId);
    if (targetIndex === -1) return;

    const deletedNotif = notifications[targetIndex];

    setDeletingIds((prev) => new Set(prev).add(notifId));
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));

    try {
      await api.delete(`/api/notifications/${notifId}`);
    } catch (err) {
      console.error("Gagal menghapus notifikasi:", err);
      setNotifications((prev) => {
        const next = [...prev];
        next.splice(targetIndex, 0, deletedNotif);
        return next;
      });
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev);
        next.delete(notifId);
        return next;
      });
    }
  };

  // Hapus semua notifikasi
  const clearAllNotifications = async () => {
    setIsClearing(true);
    try {
      await api.delete("/api/notifications");
      setNotifications([]);
    } catch (err) {
      console.error("Gagal menghapus semua notifikasi:", err);
      setErrorMessage("Gagal menghapus semua notifikasi.");
    } finally {
      setIsClearing(false);
      setShowClearConfirm(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchNotifications();
      markNotificationsAsRead();
    }
  }, [authLoading, user]);

  // Listener real-time — notifikasi baru langsung nempel
  useEffect(() => {
    if (!user) return;

    const channelName = `notifications.${user.id}`;

    echo
      .private(channelName)
      .listen(".notification.created", (event: { data: any }) => {
        setNotifications((prev) => {
          const alreadyExists = prev.some((n) => n.id === event.data.id);
          if (alreadyExists) return prev;
          return [event.data, ...prev];
        });
      });

    return () => {
      echo.leave(channelName);
    };
  }, [user]);

  // Helper Ikon berdasarkan tipe notifikasi
  const getNotifIcon = (type: string) => {
    switch (type) {
      case "booking":
        return <FiBookmark className="w-5 h-5" />;
      case "payment":
        return <FiDollarSign className="w-5 h-5" />;
      case "driver_assignment":
        return <FiMapPin className="w-5 h-5" />;
      case "booking_cancelled":
        return <FiXCircle className="w-5 h-5" />;
      default:
        return <FiBell className="w-5 h-5" />;
    }
  };

  // Helper Warna Ikon (Mendukung Dark Mode)
  const getNotifColor = (type: string) => {
    switch (type) {
      case "booking":
        return "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400";
      case "payment":
        return "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400";
      case "driver_assignment":
        return "bg-orange-50 text-orange-500 dark:bg-orange-900/30 dark:text-orange-400";
      case "booking_cancelled":
        return "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400";
    }
  };

  const formatDate = (rawDate: string) => {
    if (!rawDate) return "";
    try {
      const date = new Date(rawDate);
      return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch (_) {
      return rawDate.split("T")[0];
    }
  };

  const formatTime = (rawDate: string) => {
    if (!rawDate) return "";
    try {
      const date = new Date(rawDate);
      return date.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).replace(".", ":");
    } catch (_) {
      return "";
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  return (
    <AppLayout user={user} logout={logout}>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        
        {/* ==================== HEADER ==================== */}
        <div className="flex flex-col gap-6 mb-8">
          {/* Tombol Kembali */}
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors group self-start"
          >
            <div className="p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-all">
              <FiArrowLeft size={16} />
            </div>
            Kembali
          </button>

          {/* Title & Clear All Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Notifikasi Aktivitas
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Pantau informasi terbaru seputar pesanan, pembayaran, dan penugasan Anda.
              </p>
            </div>

            {/* Tombol Hapus Semua */}
            {!isLoading && !errorMessage && notifications.length > 0 && (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-red-600 dark:text-red-400 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-all shadow-sm self-start sm:self-auto"
                title="Bersihkan Semua"
              >
                <FiTrash2 className="w-4 h-4" />
                <span>Hapus Semua</span>
              </button>
            )}
          </div>
        </div>

        {/* ==================== KONTEN UTAMA ==================== */}
        {isLoading ? (
          /* Skeleton Loading */
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 flex items-start gap-4 animate-pulse">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-4 w-1/3 bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-1/4 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-center px-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full mb-4">
              <FiAlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Gagal Memuat Data</h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6">{errorMessage}</p>
            <button
              onClick={fetchNotifications}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#2563EB] text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
            >
              <FiRefreshCw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center px-4">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-600 mb-4">
              <FiBellOff className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Notifikasi</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Aktivitas terbaru seputar pesanan Anda akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => {
              const type = notif.type || "default";
              const isUnread = notif.is_read === false;
              const createdAt = notif.created_at || "";
              const isDeleting = deletingIds.has(notif.id);

              return (
                <div 
                  key={notif.id || Math.random()} 
                  className={`group relative p-5 rounded-3xl border transition-all flex items-start gap-4 ${
                    isUnread 
                      ? "bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800/50 shadow-sm" 
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md"
                  } ${isDeleting ? "opacity-50" : ""}`}
                >
                  {/* Ikon Notifikasi */}
                  <div className={`p-3 rounded-2xl flex-shrink-0 ${getNotifColor(type)}`}>
                    {getNotifIcon(type)}
                  </div>

                  {/* Konten Teks */}
                  <div className="flex-1 min-w-0 pr-8">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className={`text-sm font-bold truncate ${isUnread ? "text-slate-900 dark:text-white" : "text-slate-800 dark:text-slate-200"}`}>
                        {notif.title || "Informasi"}
                      </h3>
                      {isUnread && (
                        <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-[10px] font-bold uppercase rounded-md tracking-wider">
                          Baru
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-3">
                      {notif.message || ""}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      <FiClock size={12} />
                      <span>{formatDate(createdAt)} {formatTime(createdAt) ? `• ${formatTime(createdAt)}` : ""}</span>
                    </div>
                  </div>

                  {/* Tombol Hapus Satu Notifikasi */}
                  <button
                    onClick={() => deleteSingleNotification(notif.id)}
                    disabled={isDeleting}
                    className="absolute top-4 right-4 p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-all opacity-0 group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
                    title="Hapus notifikasi ini"
                  >
                    <FiTrash size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* ==================== MODAL KONFIRMASI HAPUS SEMUA ==================== */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-center">
            <div className="w-14 h-14 bg-red-50 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiTrash2 size={24} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Hapus Semua Notifikasi?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              Tindakan ini akan menghapus seluruh riwayat notifikasi Anda dan tidak dapat dibatalkan.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={clearAllNotifications}
                disabled={isClearing}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-md shadow-red-500/20 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isClearing && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>}
                Ya, Hapus Semua
              </button>
              <button
                onClick={() => setShowClearConfirm(false)}
                disabled={isClearing}
                className="w-full py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default NotificationPage;