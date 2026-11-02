import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { 
  FiPlus, 
  FiSave, 
  FiArrowLeft, 
  FiCamera, 
  FiTruck, 
  FiTag, 
  FiHash, 
  FiSettings, 
  FiDroplet, 
  FiUsers, 
  FiCalendar, 
  FiDollarSign, 
  FiUserCheck, 
  FiVideo, 
  FiFileText,
  FiCheckCircle,
  FiTool,
  FiAlertCircle
} from "react-icons/fi";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import { getStorageUrl } from "../lib/url";

export const CarAddPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  // Cek apakah mode edit berdasarkan parameter id atau state dari router
  const carDataFromState = location.state?.carData;
  const isEditMode = Boolean(id || carDataFromState);

  // State Form Input
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [engineType, setEngineType] = useState("Bensin (Gasoline)");
  const [fuelSpec, setFuelSpec] = useState("");
  const [seats, setSeats] = useState("");
  const [year, setYear] = useState("");
  const [pricePerDay, setPricePerDay] = useState("");
  const [driverPricePerDay, setDriverPricePerDay] = useState("");
  const [status, setStatus] = useState("tersedia");
  const [videoUrl, setVideoUrl] = useState("");
  const [description, setDescription] = useState("");

  // State File & Gambar
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Opsi Dropdown & Status
  const engineTypes = [
    "Bensin (Gasoline)",
    "Diesel (Gasoil)",
    "Listrik (Electric / EV)",
    "Hybrid (HEV / PHEV)",
  ];

  const statuses = [
    { key: "tersedia", label: "Tersedia", color: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800" },
    { key: "disewa", label: "Disewa", color: "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800" },
    { key: "perbaikan", label: "Perbaikan", color: "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800" },
  ];

  // Inisialisasi data jika mode Edit
  useEffect(() => {
    if (carDataFromState) {
      populateForm(carDataFromState);
    } else if (isEditMode && id) {
      // Jika user refresh halaman edit langsung di URL, fetch data mobil dari API
      const fetchCarDetail = async () => {
        try {
          const res = await api.get(`/api/cars/${id}`);
          if (res.data.status === "success" || res.data.data) {
            populateForm(res.data.data);
          }
        } catch (err) {
          console.error("Gagal mengambil detail mobil:", err);
          setErrorMessage("Gagal memuat data mobil untuk diedit.");
        }
      };
      fetchCarDetail();
    }
  }, [id, carDataFromState]);

  const populateForm = (car: any) => {
    setName(car.name || "");
    setBrand(car.brand || "");
    setPlateNumber(car.plate_number || "");
    setEngineType(car.engine_type || "Bensin (Gasoline)");
    setFuelSpec(car.fuel_spec || "");
    setSeats(car.seats?.toString() || "");
    setYear(car.year?.toString() || "");
    setPricePerDay(car.price_per_day?.toString() || "");
    setDriverPricePerDay(car.driver_price_per_day?.toString() || "");
    setStatus(car.status || "tersedia");
    setVideoUrl(car.video_url || "");
    setDescription(car.description || "");
    setExistingImageUrl(car.image || null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("brand", brand.trim());
      formData.append("plate_number", plateNumber.trim());
      formData.append("engine_type", engineType.trim());
      formData.append("fuel_spec", fuelSpec.trim());
      formData.append("seats", seats.trim());
      formData.append("year", year.trim());
      formData.append("price_per_day", pricePerDay.trim());
      formData.append("driver_price_per_day", driverPricePerDay.trim() || "0");
      formData.append("status", status);
      formData.append("video_url", videoUrl.trim());
      formData.append("description", description.trim());

      if (imageFile) {
        formData.append("image", imageFile);
      }

      let response;
      const targetId = id || (carDataFromState ? carDataFromState.id : null);

      if (isEditMode && targetId) {
        // Method spoofing untuk Laravel FormData PUT request
        formData.append("_method", "PUT");
        response = await api.post(`/api/cars/${targetId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        response = await api.post("/api/cars", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      if (response.data.status === "success" || response.status === 200 || response.status === 201) {
        alert(isEditMode ? "Mobil berhasil diperbarui!" : "Mobil berhasil ditambahkan!");
        navigate("/cars");
      }
    } catch (err: any) {
      console.error("Gagal menyimpan mobil:", err);
      const statusHttp = err.response?.status;
      const serverMsg = err.response?.data?.message;

      if (statusHttp === 403) {
        const confirmProfile = window.confirm(
          serverMsg || "Lengkapi Data Personal (No. HP & KTP) terlebih dahulu sebelum mengelola mobil."
        );
        if (confirmProfile) {
          navigate("/profile");
        }
      } else {
        setErrorMessage(serverMsg || `Terjadi kesalahan saat menyimpan data: ${err.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  // Helper class untuk input agar tidak berulang-ulang
  const inputClass = "w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all";
  const labelClass = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
  const iconClass = "absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500";

  return (
    <AppLayout user={user} logout={logout}>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        
        {/* ==================== HEADER & TOMBOL KEMBALI ==================== */}
        <div className="flex flex-col items-start gap-4 mb-6">
          <button
            onClick={() => navigate("/cars")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors group"
          >
            <div className="p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-all">
              <FiArrowLeft size={16} />
            </div>
            Kembali ke Daftar
          </button>
          
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isEditMode ? "Edit Data Mobil" : "Tambah Mobil Baru"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isEditMode ? "Perbarui informasi detail armada kendaraan Anda." : "Daftarkan armada kendaraan baru ke sistem rental."}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-2xl flex items-center gap-3 text-red-700 dark:text-red-400 text-sm">
            <FiAlertCircle size={20} className="flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Section 1: Upload Foto */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center">
            <label className="text-sm font-bold text-slate-800 dark:text-white mb-4">Foto Utama Kendaraan</label>
            <div className="relative group cursor-pointer w-40 h-40">
              <div className="w-full h-full rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center shadow-sm group-hover:border-[#2563EB] dark:group-hover:border-blue-500 transition-all">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : existingImageUrl ? (
                  <img src={getStorageUrl(existingImageUrl)} alt="Existing" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                    <FiCamera size={32} className="mb-2" />
                    <span className="text-xs font-semibold">Pilih Foto</span>
                  </div>
                )}
              </div>
              <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer" />
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-3 font-medium">Format: JPG, PNG, WEBP (Maks. 2MB)</p>
          </div>

          {/* Section 2: Informasi Utama */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-[#2563EB] dark:text-blue-400 font-bold text-sm">
              <FiTruck size={18} />
              <span>Informasi Identitas Kendaraan</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Nama Mobil</label>
                <div className="relative">
                  <span className={iconClass}><FiTruck size={16} /></span>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Avanza Veloz, Zenix Hybrid" className={inputClass} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Merek / Brand</label>
                <div className="relative">
                  <span className={iconClass}><FiTag size={16} /></span>
                  <input type="text" required value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Contoh: Toyota, Honda" className={inputClass} />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Plat Nomor</label>
                <div className="relative">
                  <span className={iconClass}><FiHash size={16} /></span>
                  <input type="text" required value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} placeholder="Contoh: BP 1234 XY" className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Spesifikasi Teknis */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-[#F97316] font-bold text-sm">
              <FiSettings size={18} />
              <span>Spesifikasi Mesin & Kapasitas</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Tipe Mesin Penggerak</label>
                <select
                  value={engineType}
                  onChange={(e) => setEngineType(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 transition-all"
                >
                  {engineTypes.map((type, idx) => (
                    <option key={idx} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Spesifikasi BBM (Opsional)</label>
                <div className="relative">
                  <span className={iconClass}><FiDroplet size={16} /></span>
                  <input type="text" value={fuelSpec} onChange={(e) => setFuelSpec(e.target.value)} placeholder="Contoh: Pertamax, Biosolar" className={inputClass} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Total Kursi</label>
                <div className="relative">
                  <span className={iconClass}><FiUsers size={16} /></span>
                  <input type="number" required value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="Contoh: 7" className={inputClass} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Tahun Kendaraan</label>
                <div className="relative">
                  <span className={iconClass}><FiCalendar size={16} /></span>
                  <input type="number" required value={year} onChange={(e) => setYear(e.target.value)} placeholder="Contoh: 2024" className={inputClass} />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Harga & Ketersediaan */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-green-600 dark:text-green-400 font-bold text-sm">
              <FiDollarSign size={18} />
              <span>Tarif & Status Ketersediaan</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Harga Sewa per Hari (Rp)</label>
                <input type="number" required value={pricePerDay} onChange={(e) => setPricePerDay(e.target.value)} placeholder="Contoh: 350000" className={inputClass} style={{ paddingLeft: '1rem' }} />
              </div>

              <div>
                <label className={labelClass}>Tarif Driver per Hari (Rp)</label>
                <input type="number" value={driverPricePerDay} onChange={(e) => setDriverPricePerDay(e.target.value)} placeholder="Isi 0 jika lepas kunci" className={inputClass} style={{ paddingLeft: '1rem' }} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Status Mobil</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {statuses.map((st) => (
                  <button
                    type="button"
                    key={st.key}
                    onClick={() => setStatus(st.key)}
                    className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                      status === st.key 
                        ? `${st.color} ring-4 ring-[#2563EB]/10 dark:ring-blue-500/20 shadow-sm` 
                        : "bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {st.key === "tersedia" && <FiCheckCircle size={16} />}
                    {st.key === "disewa" && <FiTruck size={16} />}
                    {st.key === "perbaikan" && <FiTool size={16} />}
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 5: Media & Deskripsi */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-purple-600 dark:text-purple-400 font-bold text-sm">
              <FiFileText size={18} />
              <span>Media Review & Deskripsi Tambahan</span>
            </div>

            <div>
              <label className={labelClass}>Link Video Review YouTube (Opsional)</label>
              <div className="relative">
                <span className={iconClass}><FiVideo size={16} /></span>
                <input type="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." className={inputClass} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Deskripsi Kendaraan (Opsional)</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tuliskan catatan khusus, fasilitas tambahan, atau ketentuan sewa..."
                className="w-full p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all resize-none"
              />
            </div>
          </div>

          {/* Tombol Simpan / Aksi */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate("/cars")}
              className="w-full sm:w-auto px-6 py-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-semibold transition-all shadow-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto inline-flex justify-center items-center gap-2 px-8 py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <FiSave size={18} />
              )}
              {isEditMode ? "Perbarui Mobil" : "Simpan Mobil"}
            </button>
          </div>

        </form>
      </div>
    </AppLayout>
  );
};

export default CarAddPage;