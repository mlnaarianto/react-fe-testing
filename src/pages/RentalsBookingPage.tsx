import React, { useState, useEffect } from "react";
import {
  FiClock,
  FiAlertCircle,
  FiRefreshCw,
  FiCalendar,
  FiKey,
  FiUserCheck,
  FiMessageSquare,
  FiUserPlus,
  FiCheck,
  FiX,
  FiDollarSign,
  FiCheckCircle,
  FiArrowRight
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import { useNavigate } from "react-router-dom";

export const RentalsBookingPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // State untuk melacak ID booking mana yang sedang mengecek pembayaran (QRIS)
  const [checkingPaymentIds, setCheckingPaymentIds] = useState<number[]>([]);

  // State untuk melacak ID booking mana yang sedang menyimpan konfirmasi tunai (COD)
  const [confirmingCashIds, setConfirmingCashIds] = useState<number[]>([]);

  // State untuk dialog konfirmasi tunai
  const [cashConfirmBookingId, setCashConfirmBookingId] = useState<number | null>(null);

  // State untuk Dialog Penugasan Driver
  const [assigningBookingId, setAssigningBookingId] = useState<number | null>(null);
  const [availableDrivers, setAvailableDrivers] = useState<any[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [isDriversLoading, setIsDriversLoading] = useState<boolean>(false);

  const statusOptions = ['pending', 'confirmed', 'active', 'completed', 'cancelled'];

  const fetchBookings = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.get("/api/bookings");
      if (response.data.status === "success" || response.data.data) {
        setBookings(response.data.data || []);
      } else {
        setErrorMessage("Gagal memuat data pesanan.");
      }
    } catch (err: any) {
      console.error("Gagal mengambil data pesanan:", err);
      setErrorMessage(err.response?.data?.message || `Terjadi kesalahan koneksi: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchBookings();
    }
  }, [authLoading, user]);

  const fetchAvailableDrivers = async () => {
    setIsDriversLoading(true);
    try {
      const response = await api.get("/api/drivers-list");
      setAvailableDrivers(response.data.data || []);
    } catch (err) {
      console.error("Gagal mengambil daftar driver:", err);
      setAvailableDrivers([]);
    } finally {
      setIsDriversLoading(false);
    }
  };

  const handleOpenAssignDriver = async (bookingId: number) => {
    setAssigningBookingId(bookingId);
    setSelectedDriverId(null);
    await fetchAvailableDrivers();
  };

  const handleSubmitAssignDriver = async () => {
    if (!assigningBookingId || !selectedDriverId) {
      alert("Silakan pilih driver terlebih dahulu!");
      return;
    }

    try {
      const response = await api.patch(`/api/bookings/${assigningBookingId}/assign-driver`, {
        driver_id: selectedDriverId,
      });

      if (response.status === 200) {
        alert("Driver berhasil ditugaskan!");
        setAssigningBookingId(null);
        fetchBookings();
      }
    } catch (err: any) {
      console.error("Gagal menugaskan driver:", err);
      alert(err.response?.data?.message || "Gagal menugaskan driver.");
    }
  };

  const handleUpdateStatus = async (bookingId: number, newStatus: string) => {
    try {
      const response = await api.patch(`/api/bookings/${bookingId}/status`, {
        status: newStatus,
      });

      if (response.status === 200) {
        alert("Status booking berhasil diperbarui!");
        fetchBookings();
      }
    } catch (err: any) {
      console.error("Gagal memperbarui status:", err);
      alert(err.response?.data?.message || "Gagal memperbarui status.");
    }
  };

  const handleCheckPaymentStatus = async (bookingId: number) => {
    setCheckingPaymentIds((prev) => [...prev, bookingId]);
    try {
      const response = await api.get(`/api/bookings/${bookingId}/check-payment`);
      const updatedBooking = response.data.data;
      const newPaymentStatus = updatedBooking?.payment_status || "unpaid";

      if (newPaymentStatus === "paid") {
        alert("Pembayaran penyewa terkonfirmasi LUNAS!");
      } else {
        alert("Penyewa belum menyelesaikan pembayaran QRIS.");
      }
      fetchBookings();
    } catch (err: any) {
      console.error("Gagal mengecek pembayaran:", err);
      alert(err.response?.data?.message || "Gagal mengecek status pembayaran.");
    } finally {
      setCheckingPaymentIds((prev) => prev.filter((id) => id !== bookingId));
    }
  };

  const handleConfirmCashPayment = async (bookingId: number) => {
    setConfirmingCashIds((prev) => [...prev, bookingId]);
    try {
      const response = await api.patch(`/api/bookings/${bookingId}/status`, {
        payment_status: "paid",
      });

      if (response.status === 200) {
        alert("Pembayaran tunai berhasil dikonfirmasi LUNAS!");
        fetchBookings();
      }
    } catch (err: any) {
      console.error("Gagal mengonfirmasi pembayaran tunai:", err);
      alert(err.response?.data?.message || "Gagal mengonfirmasi pembayaran tunai.");
    } finally {
      setConfirmingCashIds((prev) => prev.filter((id) => id !== bookingId));
    }
  };

  const handleSubmitCashConfirmation = async () => {
    if (cashConfirmBookingId === null) return;
    const bookingId = cashConfirmBookingId;
    setCashConfirmBookingId(null);
    await handleConfirmCashPayment(bookingId);
  };

  const handleOpenChatWithRenter = (renter: any) => {
    if (!user?.id) {
      alert("Data akun belum siap, coba lagi sesaat lagi.");
      return;
    }

    const renterId = renter?.id != null ? String(renter.id) : "";
    if (!renterId) {
      alert("ID Penyewa tidak valid.");
      return;
    }

    const renterName = renter?.name || "Penyewa";
    const renterAvatar = renter?.avatar || "";
    const currentUserId = String(user.id);

    const uniqueChatId = `room_rental_${currentUserId}_user_${renterId}`;

    const params = new URLSearchParams({
      room: uniqueChatId,
      receiver_id: renterId,
      name: `Penyewa: ${renterName}`,
    });
    if (renterAvatar) params.set("avatar", renterAvatar);

    navigate(`/chat?${params.toString()}`);
  };

  const handleOpenChatWithDriver = (driver: any) => {
    if (!user?.id) {
      alert("Data akun belum siap, coba lagi sesaat lagi.");
      return;
    }

    const driverId = driver?.id != null ? String(driver.id) : "";
    if (!driverId) {
      alert("ID Driver tidak valid.");
      return;
    }

    const driverName = driver?.name || "Driver";
    const driverAvatar = driver?.avatar || "";
    const currentUserId = String(user.id);

    const uniqueChatId = `room_rental_${currentUserId}_driver_${driverId}`;

    const params = new URLSearchParams({
      room: uniqueChatId,
      receiver_id: driverId,
      name: `Driver: ${driverName}`,
    });
    if (driverAvatar) params.set("avatar", driverAvatar);

    navigate(`/chat?${params.toString()}`);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-";
    return dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  };

  const formatPrice = (raw: any) => {
    if (raw == null) return "Rp 0";
    const numValue = Number(raw) || 0;
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(numValue);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800/50";
      case "active":
        return "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800/50";
      case "completed":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800/50";
      case "cancelled":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800/50";
      default:
        return "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800/50";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "confirmed": return "Dikonfirmasi";
      case "active": return "Berlangsung";
      case "completed": return "Selesai";
      case "cancelled": return "Dibatalkan";
      case "pending": return "Menunggu";
      default: return status || "-";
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
      <div className="max-w-6xl mx-auto space-y-6 pb-12">

        {/* ==================== HEADER ==================== */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Kelola Pesanan & Driver
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola status pesanan masuk, verifikasi pembayaran, dan penugasan driver.
          </p>
        </div>

        {/* ==================== KONTEN UTAMA ==================== */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 animate-pulse">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                  <div className="space-y-2">
                    <div className="h-6 w-48 bg-slate-100 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-32 bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                  <div className="h-8 w-24 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800 rounded" />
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
              onClick={fetchBookings}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#2563EB] text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
            >
              <FiRefreshCw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 text-center px-4">
            <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 dark:text-slate-600 mb-4">
              <FiClock size={40} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Pesanan</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Pesanan yang dibuat oleh penyewa untuk kendaraan Anda akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => {
              const car = booking.car || {};
              const renter = booking.user || {};
              const driver = booking.driver;
              const status = booking.status || "pending";
              const paymentStatus = booking.payment_status || "unpaid";
              const paymentMethod = booking.payment_method || "cod";
              const withDriver = booking.with_driver === 1 || booking.with_driver === true;
              const isPaid = paymentStatus === "paid";
              const isCheckingThisPayment = checkingPaymentIds.includes(booking.id);
              const isConfirmingThisCash = confirmingCashIds.includes(booking.id);

              return (
                <div key={booking.id} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-md transition-shadow">

                  {/* ==================== HEADER CARD ==================== */}
                  <div className="p-5 sm:p-6 bg-slate-50/50 dark:bg-slate-800/20 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-1">
                        <h3 className="font-bold text-slate-900 dark:text-white text-xl">{car.name || "Mobil Rental"}</h3>
                        <span className="px-2.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold uppercase rounded-md">
                          ID: #{booking.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                          Penyewa: <strong className="text-slate-900 dark:text-slate-200">{renter.name || "Tidak diketahui"}</strong>
                        </p>
                        <button
                          onClick={() => handleOpenChatWithRenter(renter)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900/40 rounded-lg text-[11px] font-bold transition-all border border-teal-100 dark:border-teal-800/50"
                          title="Chat Penyewa"
                        >
                          <FiMessageSquare size={12} /> Chat
                        </button>
                      </div>
                    </div>

                    {/* Status Selector */}
                    <div className="shrink-0">
                      <select
                        value={status}
                        onChange={(e) => handleUpdateStatus(booking.id, e.target.value)}
                        className={`w-full md:w-auto px-4 py-2 rounded-xl text-xs font-bold uppercase border focus:outline-none focus:ring-2 focus:ring-offset-1 dark:focus:ring-offset-slate-900 cursor-pointer appearance-none text-center ${getStatusColor(status)}`}
                        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='currentColor'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '1em', paddingRight: '2.5rem' }}
                      >
                        {statusOptions.map((st) => (
                          <option key={st} value={st} className="text-slate-800 dark:text-slate-200 font-medium bg-white dark:bg-slate-900">
                            {getStatusLabel(st)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* ==================== BODY CARD ==================== */}
                  <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* Informasi Detail */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                          <FiCalendar size={16} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Periode Sewa</p>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {formatDate(booking.start_date)} <span className="text-slate-400 mx-1">s/d</span> {formatDate(booking.end_date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                          <FiClock size={16} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Durasi & Layanan</p>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {booking.total_days} Hari <span className="text-slate-400 mx-1">•</span> 
                            <span className={withDriver ? "text-indigo-600 dark:text-indigo-400 font-bold ml-1" : "text-slate-800 dark:text-slate-200 ml-1"}>
                              {withDriver ? "Dengan Driver" : "Lepas Kunci"}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Informasi Pembayaran & Total */}
                    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Metode & Status</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                            {paymentMethod === "qris" ? "QRIS" : "COD"}
                          </span>
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                            isPaid 
                              ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800/50" 
                              : "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/50"
                          }`}>
                            {isPaid ? "Lunas" : "Belum Bayar"}
                          </span>
                        </div>
                      </div>

                      <div className="sm:text-right w-full sm:w-auto">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Total Biaya</p>
                        <p className="text-xl font-black text-[#2563EB] dark:text-blue-400">{formatPrice(booking.total_price)}</p>
                      </div>
                    </div>
                  </div>

                  {/* ==================== ACTION PANELS ==================== */}
                  {(paymentMethod === "qris" && !isPaid) || (paymentMethod === "cod" && !isPaid) || withDriver ? (
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-3">
                      
                      {/* Panel QRIS */}
                      {paymentMethod === "qris" && !isPaid && (
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="text-sm text-blue-900 dark:text-blue-300 font-medium">
                            Menunggu penyewa menyelesaikan pembayaran QRIS.
                          </div>
                          <button
                            disabled={isCheckingThisPayment}
                            onClick={() => handleCheckPaymentStatus(booking.id)}
                            className="px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 flex-shrink-0 disabled:opacity-50 w-full sm:w-auto"
                          >
                            {isCheckingThisPayment && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            {isCheckingThisPayment ? "Memeriksa..." : "Cek Pembayaran"}
                          </button>
                        </div>
                      )}

                      {/* Panel COD */}
                      {paymentMethod === "cod" && !isPaid && (
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-2xl border border-green-100 dark:border-green-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-2 text-sm text-green-800 dark:text-green-300 font-medium">
                            <FiDollarSign className="flex-shrink-0" size={18} />
                            Belum ada konfirmasi penerimaan tunai dari Anda.
                          </div>
                          <button
                            disabled={isConfirmingThisCash}
                            onClick={() => setCashConfirmBookingId(booking.id)}
                            className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 flex-shrink-0 disabled:opacity-50 w-full sm:w-auto"
                          >
                            {isConfirmingThisCash ? (
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <FiCheckCircle size={16} />
                            )}
                            {isConfirmingThisCash ? "Menyimpan..." : "Konfirmasi Tunai"}
                          </button>
                        </div>
                      )}

                      {/* Panel Driver */}
                      {withDriver && (
                        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-xl ${driver ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400" : "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"}`}>
                              <FiUserCheck size={20} />
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">Driver Bertugas</p>
                              <p className={`text-sm font-bold ${driver ? "text-green-700 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                                {driver ? driver.name : "Belum Ditugaskan"}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            {driver && (
                              <button
                                onClick={() => handleOpenChatWithDriver(driver)}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800/50 hover:bg-teal-50 dark:hover:bg-teal-900/20 rounded-xl text-xs font-bold transition-all"
                              >
                                <FiMessageSquare size={14} /> Chat Driver
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenAssignDriver(booking.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#F97316] hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 transition-all"
                            >
                              <FiUserPlus size={14} /> {driver ? "Ganti Driver" : "Tugaskan Driver"}
                            </button>
                          </div>
                        </div>
                      )}

                    </div>
                  ) : null}

                </div>
              );
            })}
          </div>
        )}

        {/* ==================== MODAL KONFIRMASI TUNAI ==================== */}
        {cashConfirmBookingId !== null && (
          <div
            className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setCashConfirmBookingId(null)}
          >
            <div
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 bg-green-50 dark:bg-green-900/30 text-green-500 rounded-full flex items-center justify-center mx-auto mb-5">
                <FiDollarSign size={32} />
              </div>

              <h3 className="font-bold text-slate-900 dark:text-white text-xl mb-2">Konfirmasi Pembayaran Tunai</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Pastikan Anda sudah benar-benar menerima uang tunai dari penyewa sebelum menandai pesanan ini sebagai LUNAS.
              </p>

              <div className="space-y-2.5">
                <button
                  onClick={handleSubmitCashConfirmation}
                  className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-green-500/20 flex items-center justify-center gap-2"
                >
                  <FiCheck size={18} /> Ya, Uang Diterima
                </button>
                <button
                  onClick={() => setCashConfirmBookingId(null)}
                  className="w-full py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== MODAL PILIH DRIVER ==================== */}
        {assigningBookingId !== null && (
          <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 text-center relative">
              <button
                onClick={() => setAssigningBookingId(null)}
                className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-full transition-colors"
              >
                <FiX size={18} />
              </button>

              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-5">
                <FiUserPlus size={32} />
              </div>

              <h3 className="font-bold text-slate-900 dark:text-white text-xl mb-2">Tugaskan Driver</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Pilih driver yang tersedia di sistem untuk pesanan ini.</p>

              {isDriversLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2563EB]" />
                </div>
              ) : availableDrivers.length === 0 ? (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl mb-6">
                  <p className="text-sm text-red-600 dark:text-red-400 font-medium">Tidak ada driver yang tersedia saat ini.</p>
                </div>
              ) : (
                <div className="space-y-2 text-left mb-6">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">Pilih Nama Driver</label>
                  <select
                    value={selectedDriverId || ""}
                    onChange={(e) => setSelectedDriverId(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 font-medium transition-all"
                  >
                    <option value="">-- Pilih Driver --</option>
                    {availableDrivers.map((drv) => (
                      <option key={drv.id} value={drv.id}>
                        {drv.name} ({drv.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  disabled={!selectedDriverId}
                  onClick={handleSubmitAssignDriver}
                  className="w-full py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiCheck size={18} /> Simpan & Tugaskan
                </button>
                <button
                  onClick={() => setAssigningBookingId(null)}
                  className="w-full py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
};

export default RentalsBookingPage;