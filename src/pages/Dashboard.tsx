import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import { getStorageUrl } from "../lib/url";
import {
  FiTruck,
  FiSearch,
  FiUsers,
  FiCalendar,
  FiUser,
  FiArrowRight,
  FiCheckCircle,
  FiEye,
  FiPlus,
} from "react-icons/fi";

interface Car {
  id: number;
  user_id: number;
  name: string;
  brand: string;
  status: string;
  seats: number;
  year: number;
  price_per_day: number;
  image?: string;
  user?: {
    name: string;
  };
  owner_name?: string;
}

const Dashboard: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const [allCars, setAllCars] = useState<Car[]>([]);
  const [filteredCars, setFilteredCars] = useState<Car[]>([]);
  const [loadingCars, setLoadingCars] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // ================= WARNA TEMA =================
  const primaryColor = "#2563EB"; // Biru
  const accentColor = "#F97316"; // Oren

  useEffect(() => {
    const fetchCars = async () => {
      try {
        const response = await api.get("/api/cars");
        if (response.data.status === "success") {
          setAllCars(response.data.data);
          setFilteredCars(response.data.data);
        }
      } catch (err) {
        console.error("Gagal mengambil data mobil:", err);
      } finally {
        setLoadingCars(false);
      }
    };

    fetchCars();
  }, []);

  const handleSearchFilter = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setFilteredCars(allCars);
    } else {
      const filtered = allCars.filter((car) => {
        const name = (car.name || "").toLowerCase();
        const brand = (car.brand || "").toLowerCase();

        let ownerStr = "";
        if (car.user && car.user.name) {
          ownerStr = car.user.name.toLowerCase();
        } else if (car.owner_name) {
          ownerStr = car.owner_name.toLowerCase();
        }

        const q = query.toLowerCase();
        return name.includes(q) || brand.includes(q) || ownerStr.includes(q);
      });
      setFilteredCars(filtered);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <AppLayout user={user} logout={logout} onSearchChange={handleSearchFilter}>
      
      {/* ==================== 1. WELCOME & CTA ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Halo, {user.name}! 👋
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm sm:text-base">
            Temukan mobil impian untuk perjalanan nyaman Anda hari ini.
          </p>
        </div>
        <Link
          to="/cars"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-blue-500/20 transition-all self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4" />
          Lihat Semua Mobil
        </Link>
      </div>

      {/* ==================== 2. STAT CARDS ==================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {/* Total Mobil */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <FiTruck size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Mobil
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              {allCars.length}
            </p>
          </div>
        </div>

        {/* Tersedia */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0">
            <FiCheckCircle size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tersedia
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              {allCars.filter((c) => c.status === "tersedia").length}
            </p>
          </div>
        </div>

        {/* Tampil */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-[#F97316] dark:text-orange-400 flex items-center justify-center shrink-0">
            <FiEye size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tampil
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
              {filteredCars.length}
            </p>
          </div>
        </div>
      </div>

      {/* ==================== 3. SECTION HEADER ==================== */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Daftar Mobil Tersedia
          </h2>
          {searchQuery && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Menampilkan hasil untuk:{" "}
              <span className="font-semibold text-[#2563EB] dark:text-blue-400">
                "{searchQuery}"
              </span>
            </p>
          )}
        </div>
        
        {/* Badge kecil penanda jumlah */}
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold self-start sm:self-auto">
          {filteredCars.length} Unit
        </span>
      </div>

      {/* ==================== 4. GRID MOBIL ==================== */}
      {loadingCars ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 overflow-hidden animate-pulse"
            >
              <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-1/4 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-5 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredCars.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 py-20 px-6 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4">
            <FiSearch size={28} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Tidak Ada Mobil
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {searchQuery
              ? `Tidak ada mobil yang cocok dengan kata kunci "${searchQuery}".`
              : "Belum ada data mobil yang tersedia saat ini."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCars.map((car) => {
            const isOwnerCar = user.id && car.user_id === user.id;

            let ownerName = "Pemilik Tidak Diketahui";
            if (car.user && car.user.name) {
              ownerName = car.user.name;
            } else if (car.owner_name) {
              ownerName = car.owner_name;
            }

            const ownerColorStyle = isOwnerCar ? accentColor : primaryColor;
            const ownerChipClass = isOwnerCar
              ? "bg-orange-50 dark:bg-orange-950/40 border-orange-200/60 dark:border-orange-900/50"
              : "bg-blue-50 dark:bg-blue-950/40 border-blue-200/60 dark:border-blue-900/50";

            return (
              <Link
                to={`/cars/${car.id}`}
                key={car.id}
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-lg dark:hover:shadow-slate-800/50 hover:border-[#2563EB]/30 dark:hover:border-blue-500/30 transition-all duration-300 flex flex-col"
              >
                {/* IMAGE & STATUS */}
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {car.image ? (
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
                  
                  {/* Overlay gradient tipis di bawah agar teks aman jika ada */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <span
                    className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-sm ${
                      car.status === "tersedia"
                        ? "bg-green-500/90 text-white"
                        : "bg-red-500/90 text-white"
                    }`}
                  >
                    {car.status}
                  </span>
                </div>

                {/* BODY */}
                <div className="p-5 flex flex-col flex-1">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">
                    {car.brand}
                  </p>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg truncate group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                    {car.name}
                  </h3>

                  <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mt-3 mb-4">
                    <span className="inline-flex items-center gap-1.5">
                      <FiUsers className="w-4 h-4" /> {car.seats} Kursi
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FiCalendar className="w-4 h-4" /> {car.year}
                    </span>
                  </div>

                  {/* Owner chip */}
                  <div className={`mt-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border self-start max-w-full ${ownerChipClass}`}>
                    <FiUser className="w-3.5 h-3.5 shrink-0" style={{ color: ownerColorStyle }} />
                    <span className="text-xs font-semibold truncate" style={{ color: ownerColorStyle }}>
                      {isOwnerCar ? `Milik Anda (${ownerName})` : `Milik ${ownerName}`}
                    </span>
                  </div>
                </div>

                {/* FOOTER */}
                <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                      Harga Sewa
                    </p>
                    <p className="text-[#2563EB] dark:text-blue-400 font-bold text-base mt-0.5">
                      {formatPrice(car.price_per_day)}
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-normal ml-1">
                        / hari
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center group-hover:bg-[#2563EB] group-hover:border-[#2563EB] group-hover:text-white transition-all shadow-sm">
                    <FiArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
};

export default Dashboard;