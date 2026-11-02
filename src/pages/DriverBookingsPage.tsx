import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  FiClock, 
  FiAlertCircle, 
  FiRefreshCw, 
  FiCalendar, 
  FiUser, 
  FiShoppingBag, 
  FiMessageSquare, 
  FiNavigation,
  FiCheckCircle,
  FiXCircle,
  FiInfo,
  FiArrowLeft
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";

export const DriverBookingsPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [assignedBookings, setAssignedBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDriverBookings = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.get("/api/bookings");
      if (response.data.status === "success" || response.data.data) {
        setAssignedBookings(response.data.data || []);
      } else {
        setErrorMessage("Gagal memuat data penugasan.");
      }
    } catch (err: any) {
      console.error("Gagal mengambil data penugasan driver:", err);
      setErrorMessage(err.response?.data?.message || `Terjadi kesalahan koneksi: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchDriverBookings();
    }
  }, [authLoading, user]);

  const handleOpenChatWithRentalOwner = (rentalOwner: any) => {
    if (!rentalOwner) {
      alert("Informasi perental tidak tersedia.");
      return;
    }

    if (!user?.id) {
      alert("Data akun belum siap, coba lagi sesaat lagi.");
      return;
    }

    const ownerId = rentalOwner.id != null ? String(rentalOwner.id) : "";
    if (!ownerId) {
      alert("ID Perental tidak valid.");
      return;
    }

    const ownerName = rentalOwner.name || "Perental";
    const ownerAvatar = rentalOwner.avatar ? String(rentalOwner.avatar) : "";
    const currentUserId = String(user.id);

    const uniqueChatId = `room_rental_${ownerId}_driver_${currentUserId}`;

    const params = new URLSearchParams({
      room: uniqueChatId,
      receiver_id: ownerId,
      name: `Perental: ${ownerName}`,
    });
    if (ownerAvatar) params.set("avatar", ownerAvatar);

    navigate(`/chat?${params.toString()}`);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    return dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold uppercase tracking-wider border border-blue-100 dark:border-blue-800/50">
            <FiClock size={12} /> Berlangsung
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg text-xs font-bold uppercase tracking-wider border border-green-100 dark:border-green-800/50">
            <FiCheckCircle size={12} /> Selesai
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-xs font-bold uppercase tracking-wider border border-red-100 dark:border-red-800/50">
            <FiXCircle size={12} /> Dibatalkan
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-lg text-xs font-bold uppercase tracking-wider border border-orange-100 dark:border-orange-800/50">
            <FiInfo size={12} /> Menunggu
          </span>
        );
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
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        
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

          {/* Title */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Tugas Penugasan
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Lihat jadwal dan tugas antar-jemput kendaraan rental Anda.
            </p>
          </div>
        </div>

        {/* ==================== KONTEN UTAMA ==================== */}
        {isLoading ? (
          /* Skeleton Loading */
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                  <div className="space-y-2">
                    <div className="h-5 w-40 bg-slate-100 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="h-6 w-24 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                </div>
                <div className="space-y-3">
                  <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded" />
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
              onClick={fetchDriverBookings}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#2563EB] text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
            >
              <FiRefreshCw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : assignedBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center px-4">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-600 mb-4">
              <FiNavigation size={40} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Penugasan</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Perental yang terhubung akan muncul di sini setelah kamu ditugaskan pada sebuah booking.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {assignedBookings.map((booking) => {
              const car = booking.car || {};
              const renter = booking.user || {};
              const rentalOwner = booking.rental_owner || booking.perental || car.user || {};
              const status = booking.status || "pending";

              const startDateFormatted = formatDate(booking.start_date);
              const endDateFormatted = formatDate(booking.end_date);

              return (
                <div key={booking.id} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                  
                  {/* HEADER CARD */}
                  <div className="p-5 sm:p-6 bg-slate-50/50 dark:bg-slate-800/20 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">{car.name || "Mobil Rental"}</h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">ID Booking: #{booking.id}</p>
                    </div>
                    <div>{getStatusBadge(status)}</div>
                  </div>

                  {/* INFORMASI DETAIL */}
                  <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                          <FiUser size={16} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Penyewa Mobil</p>
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{renter.name || "-"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                          <FiCalendar size={16} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Jadwal Penugasan</p>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {startDateFormatted} <span className="text-slate-400 mx-1">s/d</span> {endDateFormatted}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* INFO PERENTAL & AKSI */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <FiShoppingBag size={18} />
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Pengelola / Perental</p>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{rentalOwner.name || "Admin Rental"}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenChatWithRentalOwner(rentalOwner)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800/50 hover:bg-teal-100 dark:hover:bg-teal-900/40 rounded-xl text-xs font-bold transition-all cursor-pointer w-full sm:w-auto"
                    >
                      <FiMessageSquare size={16} /> Chat Perental
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </AppLayout>
  );
};

export default DriverBookingsPage;