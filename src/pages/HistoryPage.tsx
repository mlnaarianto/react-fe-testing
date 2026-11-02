import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  FiClock, 
  FiAlertCircle, 
  FiRefreshCw, 
  FiCalendar, 
  FiKey, 
  FiUserCheck, 
  FiMessageSquare, 
  FiX,
  FiCheckCircle,
  FiXCircle,
  FiInfo
} from "react-icons/fi";
import { MdQrCode } from "react-icons/md";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";

export const HistoryPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // State untuk Modal QRIS
  const [selectedBookingForQris, setSelectedBookingForQris] = useState<any | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState<boolean>(false);

  const navigate = useNavigate();

  const fetchBookings = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.get("/api/bookings/my-history");
      if (response.data.status === "success" || response.data.data) {
        setBookings(response.data.data || []);
      } else {
        setErrorMessage("Gagal memuat riwayat pemesanan.");
      }
    } catch (err: any) {
      console.error("Gagal mengambil riwayat booking:", err);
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

  const handleCancelBooking = async (bookingId: number) => {
    const confirm = window.confirm("Yakin ingin membatalkan pesanan ini?");
    if (!confirm) return;

    try {
      const response = await api.patch(`/api/bookings/${bookingId}/cancel`);
      if (response.status === 200) {
        alert("Booking berhasil dibatalkan.");
        fetchBookings();
      }
    } catch (err: any) {
      console.error("Gagal membatalkan booking:", err);
      alert(err.response?.data?.message || "Gagal membatalkan pesanan.");
    }
  };

  const handleCheckQrisPayment = async (bookingId: number) => {
    setIsCheckingPayment(true);
    try {
      const response = await api.get(`/api/bookings/${bookingId}/check-payment`);
      const updatedBooking = response.data.data;
      const newPaymentStatus = updatedBooking?.payment_status || "unpaid";

      if (newPaymentStatus === "paid") {
        alert("Pembayaran QRIS terkonfirmasi LUNAS!");
        setSelectedBookingForQris(null);
      } else {
        alert("Pembayaran belum diterima. Pastikan sudah scan & bayar QR, lalu coba cek lagi.");
      }
      fetchBookings();
    } catch (err: any) {
      console.error("Gagal mengecek pembayaran:", err);
      alert(err.response?.data?.message || "Gagal mengecek status pembayaran.");
      fetchBookings();
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const handleOpenChat = (carData: any) => {
    if (!carData) {
      alert("Informasi kendaraan tidak tersedia.");
      return;
    }

    if (!user?.id) {
      alert("Data akun belum siap, coba lagi sesaat lagi.");
      return;
    }

    const ownerMap = carData.user || carData.owner;
    const ownerId =
      ownerMap && ownerMap.id != null
        ? String(ownerMap.id)
        : carData.user_id != null
          ? String(carData.user_id)
          : "";

    if (!ownerId) {
      alert("ID Perental tidak valid.");
      return;
    }

    const ownerName = (ownerMap && ownerMap.name) || "Perental";
    // 🟢 PERBAIKAN TS: Menggunakan ownerMap.avatar bukan ownerAvatar
    const ownerAvatar = (ownerMap && ownerMap.avatar) ? String(ownerMap.avatar) : "";
    const currentUserId = String(user.id);

    const uniqueChatId = `room_rental_${ownerId}_user_${currentUserId}`;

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

  const formatPrice = (raw: any) => {
    if (raw == null) return "Rp 0";
    const numValue = Number(raw) || 0;
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(numValue);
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Riwayat Pemesanan
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Kelola dan pantau status pemesanan kendaraan rental Anda.
            </p>
          </div>
          <button
            onClick={fetchBookings}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm self-start sm:self-auto"
          >
            <FiRefreshCw size={16} /> Segarkan Data
          </button>
        </div>

        {/* ==================== KONTEN UTAMA ==================== */}
        {isLoading ? (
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
                <div className="grid grid-cols-2 gap-4">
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Belum Ada Riwayat</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Pemesanan kendaraan yang Anda lakukan akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => {
              const car = booking.car || {};
              const driver = booking.driver;
              const status = booking.status || "pending";
              const paymentStatus = booking.payment_status || "unpaid";
              const paymentMethod = booking.payment_method || "cod";
              const withDriver = booking.with_driver === 1 || booking.with_driver === true;
              const isPaid = paymentStatus === "paid";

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
                    <div className="space-y-3">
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
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Durasi</p>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{booking.total_days} Hari</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg shrink-0">
                          <FiKey size={16} />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Layanan</p>
                          <p className={`text-sm font-bold ${withDriver ? "text-indigo-600 dark:text-indigo-400" : "text-slate-800 dark:text-slate-200"}`}>
                            {withDriver ? "Dengan Driver" : "Lepas Kunci"}
                          </p>
                        </div>
                      </div>
                      {withDriver && driver && (
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-lg shrink-0">
                            <FiUserCheck size={16} />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-green-600/70 dark:text-green-400/70 uppercase tracking-wider mb-0.5">Nama Driver</p>
                            <p className="text-sm font-bold text-green-700 dark:text-green-400">{driver.name}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* INFORMASI PEMBAYARAN & TOTAL */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/40 border-y border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Status Pembayaran</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase bg-white dark:bg-slate-900 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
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

                    <div className="sm:text-right">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">Total Biaya</span>
                      <span className="text-xl font-black text-[#2563EB] dark:text-blue-400">{formatPrice(booking.total_price)}</span>
                    </div>
                  </div>

                  {/* TOMBOL AKSI */}
                  <div className="p-5 sm:p-6 flex flex-wrap items-center gap-3">
                    {!isPaid && paymentMethod === "qris" && status !== "cancelled" && (
                      <button
                        onClick={() => setSelectedBookingForQris(booking)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
                      >
                        <MdQrCode size={16} /> Bayar via QRIS
                      </button>
                    )}

                    <button
                      onClick={() => handleOpenChat(car)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800/50 hover:bg-teal-100 dark:hover:bg-teal-900/40 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      <FiMessageSquare size={16} /> Chat Perental
                    </button>

                    {status === "pending" && (
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-200 dark:hover:border-red-800/50 rounded-xl text-xs font-bold transition-all sm:ml-auto"
                      >
                        <FiX size={16} /> Batalkan Pesanan
                      </button>
                    )}
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* ==================== MODAL QRIS ==================== */}
        {selectedBookingForQris && (
          <div className="fixed inset-0 bg-slate-900/60 dark:bg-black/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 sm:p-8 shadow-2xl relative border border-slate-200 dark:border-slate-800 text-center">
              <button
                onClick={() => setSelectedBookingForQris(null)}
                className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-full transition-colors"
              >
                <FiX size={18} />
              </button>

              <div className="w-14 h-14 bg-[#2563EB]/10 text-[#2563EB] dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <MdQrCode size={28} />
              </div>

              <h3 className="font-bold text-slate-900 dark:text-white text-xl">Pembayaran QRIS</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6 leading-relaxed">
                Silakan scan QR Code di bawah ini menggunakan aplikasi mobile banking atau e-wallet Anda.
              </p>

              <div className="p-3 bg-white rounded-2xl border border-slate-200 inline-block shadow-sm mb-5">
                {selectedBookingForQris.qris_url ? (
                  <img
                    src={selectedBookingForQris.qris_url}
                    alt="QRIS Code"
                    className="w-48 h-48 object-contain mx-auto rounded-lg"
                  />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-xs font-medium text-slate-400 bg-slate-50 rounded-lg">
                    QR belum tersedia.<br/>Hubungi Perental.
                  </div>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3 mb-6 border border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-0.5">Total Tagihan</span>
                <span className="text-2xl font-black text-[#2563EB] dark:text-blue-400">{formatPrice(selectedBookingForQris.total_price)}</span>
              </div>

              <div className="space-y-2.5">
                <button
                  disabled={isCheckingPayment}
                  onClick={() => handleCheckQrisPayment(selectedBookingForQris.id)}
                  className="w-full py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isCheckingPayment && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  Cek Status Pembayaran
                </button>
                <button
                  onClick={() => setSelectedBookingForQris(null)}
                  className="w-full py-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-all"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
};

export default HistoryPage;