import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  FiPlus, 
  FiRefreshCw, 
  FiAlertCircle, 
  FiSearch, 
  FiTruck, 
  FiCalendar, 
  FiUsers,
  FiCheckCircle,
  FiXCircle,
  FiEdit2,
  FiTrash2,
  FiArrowRight
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import { getStorageUrl } from "../lib/url";

export const CarPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const [cars, setCars] = useState<any[]>([]);
  const [filteredCars, setFilteredCars] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  const navigate = useNavigate();

  // ================= WARNA TEMA =================
  const primaryColor = '#2563EB'; // Biru
  const accentColor = '#F97316';  // Oren

  const fetchCars = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await api.get("/api/cars");
      if (response.data.status === "success" || response.data.data) {
        const carList = response.data.data || [];
        setCars(carList);
        setFilteredCars(carList);
      } else {
        setErrorMessage("Gagal memuat data mobil dari server.");
      }
    } catch (err: any) {
      console.error("Gagal mengambil data mobil:", err);
      setErrorMessage(err.response?.data?.message || `Terjadi kesalahan koneksi ke server: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchCars();
    }
  }, [authLoading, user]);

  // ================= LOGIKA FILTERING (Pencarian & Status) =================
  useEffect(() => {
    let result = cars;
    
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(car => {
        const name = (car.name || '').toLowerCase();
        const brand = (car.brand || '').toLowerCase();
        const plate = (car.plate_number || '').toLowerCase();
        
        // Ambil nama pemilik agar bisa dicari lewat search bar juga
        let ownerStr = '';
        if (car.user && car.user.name) {
          ownerStr = car.user.name.toLowerCase();
        } else if (car.owner_name) {
          ownerStr = car.owner_name.toLowerCase();
        }

        return name.includes(query) ||
               brand.includes(query) ||
               plate.includes(query) ||
               ownerStr.includes(query);
      });
    }

    if (statusFilter !== 'all') {
      result = result.filter(car => car.status === statusFilter);
    }

    setFilteredCars(result);
  }, [searchQuery, statusFilter, cars]);

  const handleSearchFilter = (query: string) => {
    setSearchQuery(query);
  };

  if (authLoading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!user) {
    window.location.href = '/login';
    return null;
  }

  const userRoles = user.roles?.map(r => r.toLowerCase()) || [];
  const canManageCars = !userRoles.includes('penyewa') && !userRoles.includes('driver');
  const isSuperAdmin = userRoles.includes('super admin');

  // 👇 Navigasi khusus ke halaman edit berdasarkan ID mobil
  const handleOpenEdit = (car: any, e: React.MouseEvent) => {
    e.stopPropagation(); // Mencegah card ikut ter-klik
    navigate(`/cars/${car.id}/edit`, { state: { carData: car } });
  };

  const handleDeleteCar = async (carId: number, carName: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Mencegah card ikut ter-klik
    const confirm = window.confirm(`Yakin ingin menghapus "${carName}"? Tindakan ini tidak dapat dibatalkan.`);
    if (!confirm) return;

    try {
      await api.delete(`/api/cars/${carId}`);
      setCars(prev => prev.filter(c => c.id !== carId));
      alert('Mobil berhasil dihapus');
    } catch (e: any) {
      console.error("Gagal menghapus mobil:", e);
      alert(e.response?.data?.message || `Terjadi kesalahan koneksi: ${e.message}`);
    }
  };


  const formatPrice = (raw: any) => {
    if (raw == null) return 'Rp 0';
    const numValue = Number(raw) || 0;
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(numValue);
  };

  return (
    <AppLayout user={user} logout={logout} onSearchChange={handleSearchFilter}>
      <div className="max-w-7xl mx-auto">
        
        {/* ==================== 1. HEADER HALAMAN ==================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Daftar Mobil Rental
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base">
              Kelola armada kendaraan, status, dan harga sewa secara terpusat.
            </p>
          </div>
          {canManageCars && (
            <Link
              to="/car-add"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-500/20 transition-all self-start sm:self-auto"
            >
              <FiPlus className="w-5 h-5" />
              Tambah Mobil
            </Link>
          )}
        </div>

        {/* ==================== 2. FILTER & STATUS BAR ==================== */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {searchQuery ? (
              <span className="text-[#2563EB] dark:text-blue-400 font-semibold">
                Hasil pencarian: "{searchQuery}"
              </span>
            ) : (
              <span>Total armada: {filteredCars.length} Unit</span>
            )}
          </div>

          {/* Pill Filters */}
          <div className="flex items-center gap-2 w-full lg:w-auto overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap border ${
                statusFilter === 'all' 
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-sm shadow-blue-500/20' 
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              Semua Status
            </button>
            <button
              onClick={() => setStatusFilter('tersedia')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap border ${
                statusFilter === 'tersedia' 
                  ? 'bg-green-600 text-white border-green-600 shadow-sm shadow-green-500/20' 
                  : 'bg-white dark:bg-slate-900 text-green-700 dark:text-green-400 border-slate-200 dark:border-slate-700 hover:bg-green-50 dark:hover:bg-slate-800'
              }`}
            >
              Tersedia
            </button>
            <button
              onClick={() => setStatusFilter('disewa')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap border ${
                statusFilter === 'disewa' 
                  ? 'bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20' 
                  : 'bg-white dark:bg-slate-900 text-orange-700 dark:text-orange-400 border-slate-200 dark:border-slate-700 hover:bg-orange-50 dark:hover:bg-slate-800'
              }`}
            >
              Disewa
            </button>
            <button
              onClick={() => setStatusFilter('perbaikan')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap border ${
                statusFilter === 'perbaikan' 
                  ? 'bg-red-600 text-white border-red-600 shadow-sm shadow-red-500/20' 
                  : 'bg-white dark:bg-slate-900 text-red-700 dark:text-red-400 border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-slate-800'
              }`}
            >
              Perbaikan
            </button>
          </div>
        </div>

        {/* ==================== 3. KONTEN UTAMA ==================== */}
        {isLoading ? (
          /* Skeleton Loading */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 overflow-hidden animate-pulse">
                <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/4 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-5 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="h-8 w-full rounded bg-slate-100 dark:bg-slate-800 mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          /* Error State */
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-red-200 dark:border-red-900/50 shadow-sm text-center px-4">
            <div className="p-4 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full mb-4">
              <FiAlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Gagal Memuat Data</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-md mb-6">{errorMessage}</p>
            <button
              onClick={fetchCars}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm shadow-blue-500/20"
            >
              <FiRefreshCw className="w-4 h-4" /> Coba Lagi
            </button>
          </div>
        ) : filteredCars.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center px-4">
            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4">
              <FiSearch size={28} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Tidak Ada Mobil
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              {searchQuery || statusFilter !== 'all' 
                ? "Tidak ada mobil yang cocok dengan kriteria pencarian atau filter status Anda." 
                : "Belum ada data mobil yang tersedia saat ini."}
            </p>
          </div>
        ) : (
          /* Grid Card Modern */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCars.map((car) => {
              const hasImage = car.image && car.image.toString().trim() !== '';
              
              // Cek kepemilikan mobil
              const isOwnerCar = user.id && car.user_id === user.id;
              const canEditThisCar = canManageCars && (isOwnerCar || isSuperAdmin);

              // Ambil nama pemilik
              let ownerName = 'Pemilik Tidak Diketahui';
              if (car.user && car.user.name) {
                ownerName = car.user.name;
              } else if (car.owner_name) {
                ownerName = car.owner_name;
              }

              // Tentukan warna (Oren jika milik sendiri, Biru jika milik orang lain)
              const ownerColorStyle = isOwnerCar ? accentColor : primaryColor;
              const ownerChipClass = isOwnerCar
                ? "bg-orange-50 dark:bg-orange-950/40 border-orange-200/60 dark:border-orange-900/50"
                : "bg-blue-50 dark:bg-blue-950/40 border-blue-200/60 dark:border-blue-900/50";

              return (
                <div
                  key={car.id}
                  onClick={() => navigate(`/cars/${car.id}`)}
                  className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg dark:hover:shadow-slate-800/50 hover:border-[#2563EB]/30 dark:hover:border-blue-500/30 transition-all duration-300 flex flex-col cursor-pointer"
                >
                  <div className="flex flex-col h-full">
                    {/* Foto Mobil & Badge Status */}
                    <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {hasImage ? (
                        <img
                          src={getStorageUrl(car.image)}
                          alt={car.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
                          <FiTruck size={42} />
                        </div>
                      )}
                      
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                      <span className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-sm ${
                        car.status === 'tersedia' ? 'bg-green-500/90 text-white' : 
                        car.status === 'disewa' ? 'bg-orange-500/90 text-white' : 'bg-red-500/90 text-white'
                      }`}>
                        {car.status === 'tersedia' ? <FiCheckCircle size={12} /> : <FiXCircle size={12} />}
                        {car.status}
                      </span>
                    </div>

                    {/* Informasi Singkat Mobil */}
                    <div className="p-5 flex flex-col flex-1">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                        {car.brand || '-'}
                      </p>
                      <h3 className="font-bold text-slate-900 dark:text-white text-lg truncate group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                        {car.name || 'Tanpa Nama'}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Plat: <span className="font-medium">{car.plate_number || '-'}</span>
                      </p>

                      <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mt-3 mb-4">
                        <span className="inline-flex items-center gap-1.5">
                          <FiUsers className="w-4 h-4" /> {car.seats || '-'} Kursi
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FiCalendar className="w-4 h-4" /> {car.year || '-'}
                        </span>
                      </div>

                      {/* Label Nama Pemilik */}
                      <div className={`mt-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border self-start max-w-full ${ownerChipClass}`}>
                        <span className="text-xs" style={{ color: ownerColorStyle }}>👤</span>
                        <span className="text-xs font-semibold truncate" style={{ color: ownerColorStyle }}>
                          {isOwnerCar ? `Milik Anda (${ownerName})` : `Milik ${ownerName}`}
                        </span>
                      </div>
                    </div>

                    {/* Harga & Tombol Aksi */}
                    <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                      <div>
                        <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                          Tarif Sewa
                        </p>
                        <p className="text-[#2563EB] dark:text-blue-400 font-bold text-base mt-0.5">
                          {formatPrice(car.price_per_day)}
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-normal ml-1">/ hari</span>
                        </p>
                      </div>

                      {/* Tombol Manajemen (Hanya tampil jika user adalah pemilik mobil / Super Admin) */}
                      {canEditThisCar ? (
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => handleOpenEdit(car, e)}
                            className="p-2 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg border border-slate-200 dark:border-slate-700 transition-all shadow-sm"
                            title="Edit Mobil"
                          >
                            <FiEdit2 size={14} />
                          </button>
                          <button
                            onClick={(e) => handleDeleteCar(car.id, car.name || 'mobil ini', e)}
                            className="p-2 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-900/30 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg border border-slate-200 dark:border-slate-700 transition-all shadow-sm"
                            title="Hapus Mobil"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="shrink-0 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center group-hover:bg-[#2563EB] group-hover:border-[#2563EB] group-hover:text-white transition-all shadow-sm">
                          <FiArrowRight className="w-4 h-4" />
                        </div>
                      )}
                    </div>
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

export default CarPage;