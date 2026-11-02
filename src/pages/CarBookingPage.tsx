import React, { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { 
  FiArrowLeft, 
  FiTruck, 
  FiCalendar, 
  FiUserCheck, 
  FiCreditCard, 
  FiFileText, 
  FiCheckCircle, 
  FiAlertCircle,
  FiInfo,
  FiChevronRight
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";

export const CarBookingPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  // Ambil data mobil yang dikirim melalui router state (atau fetch jika di-refresh)
  const carFromState = location.state?.carData;
  const [car, setCar] = useState<any>(carFromState || null);
  const [isLoadingCar, setIsLoadingCar] = useState<boolean>(!carFromState);

  // State Form Pemesanan
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [withDriver, setWithDriver] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Jika halaman di-refresh langsung dari URL /cars/:id/book, ambil data mobil dari API
  React.useEffect(() => {
    if (!car && id) {
      const fetchCar = async () => {
        try {
          const res = await api.get(`/api/cars/${id}`);
          if (res.data.status === "success" || res.data.data) {
            setCar(res.data.data);
          }
        } catch (err) {
          console.error("Gagal mengambil data mobil:", err);
          setErrorMessage("Gagal memuat informasi kendaraan.");
        } finally {
          setIsLoadingCar(false);
        }
      };
      fetchCar();
    }
  }, [car, id]);

  // Tarif kalkulasi
  const carRatePerDay = Number(car?.price_per_day) || 0;
  const driverRatePerDay = Number(car?.driver_price_per_day) || 0;

  // Hitung total hari
  const calculateTotalDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays + 1 : 0;
  };

  const totalDays = calculateTotalDays();
  const totalPrice = totalDays > 0 ? totalDays * (carRatePerDay + (withDriver ? driverRatePerDay : 0)) : 0;

  const formatPrice = (raw: any) => {
    if (raw == null) return "Rp 0";
    const numValue = Number(raw) || 0;
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(numValue);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      alert("Silakan pilih tanggal mulai dan selesai sewa!");
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      alert("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await api.post("/api/bookings", {
        car_id: car.id,
        start_date: startDate,
        end_date: endDate,
        with_driver: withDriver,
        payment_method: paymentMethod,
        notes: notes.trim(),
      });

      if (response.status === 201 || response.data.status === "success") {
        alert("Booking berhasil dibuat! Silakan cek riwayat pesanan.");
        navigate("/history");
      }
    } catch (err: any) {
      console.error("Gagal membuat booking:", err);
      const statusHttp = err.response?.status;
      const serverMsg = err.response?.data?.message || "Gagal membuat pemesanan.";

      if (statusHttp === 403 && serverMsg.toLowerCase().includes("data personal")) {
        const confirmProfile = window.confirm(serverMsg + "\n\nlengkapi data personal sekarang?");
        if (confirmProfile) {
          navigate("/profile");
        }
      } else {
        setErrorMessage(serverMsg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoadingCar) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#2563EB] mb-4"></div>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Memuat informasi kendaraan...</p>
      </div>
    );
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  if (!car) {
    return (
      <AppLayout user={user} logout={logout}>
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-8 max-w-lg mx-auto mt-10">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
            <FiAlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Oops, Terjadi Kesalahan</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">Informasi kendaraan tidak ditemukan atau gagal dimuat.</p>
          <button onClick={() => navigate("/cars")} className="px-6 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm">
            Kembali ke Daftar Mobil
          </button>
        </div>
      </AppLayout>
    );
  }

  // Helper class untuk input agar seragam
  const inputClass = "w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all font-medium";
  const labelClass = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

  return (
    <AppLayout user={user} logout={logout}>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        
        {/* ==================== HEADER & TOMBOL KEMBALI ==================== */}
        <div className="flex flex-col items-start gap-4 mb-8">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors group"
          >
            <div className="p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-all">
              <FiArrowLeft size={16} />
            </div>
            Kembali
          </button>
          
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Form Pemesanan Mobil
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Lengkapi jadwal dan opsi tambahan sewa kendaraan Anda.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-2xl flex items-center gap-3 text-red-700 dark:text-red-400 text-sm mb-6">
            <FiAlertCircle size={20} className="flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* ==================== KOLOM KIRI (FORM) ==================== */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Ringkasan Mobil */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 flex items-center gap-5">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 rounded-2xl flex items-center justify-center flex-shrink-0">
                <FiTruck size={32} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#2563EB] dark:text-blue-400 uppercase tracking-widest">{car.brand}</span>
                <h3 className="font-bold text-slate-900 dark:text-white text-lg">{car.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Tarif: <strong className="text-[#2563EB] dark:text-blue-400">{formatPrice(carRatePerDay)}</strong> / hari
                  {driverRatePerDay > 0 && ` • Sopir: ${formatPrice(driverRatePerDay)} / hari`}
                </p>
              </div>
            </div>

            {/* Jadwal Sewa */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-[#2563EB] dark:text-blue-400 font-bold text-sm">
                <FiCalendar size={18} /> Jadwal Sewa Kendaraan
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Tanggal Mulai</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Tanggal Selesai</label>
                  <input
                    type="date"
                    required
                    min={startDate || new Date().toISOString().split("T")[0]}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              {totalDays > 0 && (
                <div className="p-3.5 bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/50 text-green-700 dark:text-green-400 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-2">
                  <FiInfo size={16} /> Total Durasi Sewa: {totalDays} Hari
                </div>
              )}
            </div>

            {/* Opsi Tambahan & Pembayaran */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-[#F97316] font-bold text-sm">
                <FiUserCheck size={18} /> Opsi & Pembayaran
              </div>

              {/* Toggle Driver */}
              {driverRatePerDay > 0 && (
                <label className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <FiUserCheck className="text-[#F97316]" /> Gunakan Jasa Sopir
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Tambahan biaya {formatPrice(driverRatePerDay)} / hari
                    </p>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withDriver}
                      onChange={(e) => setWithDriver(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#2563EB]"></div>
                  </div>
                </label>
              )}

              {/* Metode Pembayaran */}
              <div>
                <label className={labelClass}>Metode Pembayaran</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                    <FiCreditCard size={16} />
                  </span>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-all font-medium appearance-none"
                  >
                    <option value="cod">Bayar di Tempat (COD / Tunai)</option>
                    <option value="qris">QRIS (Online / Midtrans)</option>
                  </select>
                  <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-400">
                    <FiChevronRight size={16} className="rotate-90" />
                  </span>
                </div>
              </div>
            </div>

            {/* Catatan */}
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-teal-600 dark:text-teal-400 font-bold text-sm">
                <FiFileText size={18} /> Catatan Tambahan (Opsional)
              </div>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Tolong siapkan mobil bersih jam 8 pagi..."
                className="w-full p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all resize-none font-medium"
              />
            </div>
          </div>

          {/* ==================== KOLOM KANAN (STICKY SUMMARY) ==================== */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-[#2563EB] p-6 sm:p-8 rounded-3xl shadow-lg shadow-blue-500/20 text-white space-y-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-blue-200 mb-1">Ringkasan Biaya</h3>
                <p className="text-3xl font-black">{formatPrice(totalPrice)}</p>
              </div>

              {totalDays > 0 ? (
                <div className="space-y-3 pt-4 border-t border-blue-400/50 text-sm">
                  <div className="flex justify-between text-blue-100">
                    <span>Sewa Mobil ({totalDays} hari)</span>
                    <span className="font-semibold">{formatPrice(totalDays * carRatePerDay)}</span>
                  </div>
                  {withDriver && (
                    <div className="flex justify-between text-blue-100">
                      <span>Jasa Sopir ({totalDays} hari)</span>
                      <span className="font-semibold">{formatPrice(totalDays * driverRatePerDay)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-blue-400/50 flex justify-between font-bold text-white text-base">
                    <span>Total Biaya</span>
                    <span>{formatPrice(totalPrice)}</span>
                  </div>
                </div>
              ) : (
                <div className="pt-4 border-t border-blue-400/50 text-blue-200 text-sm italic">
                  Pilih tanggal sewa untuk melihat total biaya.
                </div>
              )}

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting || totalDays <= 0}
                  className="w-full py-4 bg-white text-[#2563EB] hover:bg-slate-50 rounded-xl text-sm font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <FiCheckCircle size={18} />
                  )}
                  Konfirmasi & Buat Pesanan
                </button>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="w-full py-3.5 mt-3 bg-transparent text-blue-100 hover:text-white border border-blue-400/50 hover:border-white rounded-xl text-sm font-semibold transition-all"
                >
                  Batal
                </button>
              </div>

              <p className="text-center text-[11px] text-blue-200 leading-relaxed pt-2">
                Pastikan data dan tanggal sudah benar sebelum melanjutkan.
              </p>
            </div>
          </div>

        </form>
      </div>
    </AppLayout>
  );
};

export default CarBookingPage;