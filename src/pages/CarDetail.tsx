import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import YouTube from "react-youtube";
import { AppLayout } from "../layouts/AppLayout";
import { useAuth } from "../hooks/useAuth";
import api from "../lib/axios";
import { getStorageUrl } from "../lib/url";
import {
  FiArrowLeft, FiTruck, FiUser, FiSettings,
  FiFileText, FiCheckCircle, FiXCircle, FiPlayCircle,
  FiMapPin, FiMap, FiExternalLink, FiCopy, FiCheck,
  FiZoomIn, FiX, FiNavigation, FiPhone, FiCalendar,
  FiUsers, FiInfo, FiMail, FiMapPin as FiLocation, FiDroplet
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix icon marker Leaflet bawaan agar tampil sempurna di React
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface Car {
  id: number;
  name: string;
  brand: string;
  plate_number: string;
  engine_type: string;
  fuel_spec?: string;
  seats: number;
  year: number;
  price_per_day: number;
  driver_price_per_day?: number;
  description?: string;
  image?: string;
  video_url?: string;
  status: string;
  user?: {
    name: string;
    email: string;
    personal_data?: {
      phone?: string;
      address?: string;
    };
    rental_application?: {
      business_name?: string;
      formatted_address?: string;
      business_address?: string;
      latitude?: string | number;
      longitude?: string | number;
    };
  };
}

// ================= HELPER NOMOR TELEPON / WHATSAPP =================
const sanitizePhone = (phone: string) => phone.replace(/[^0-9+]/g, "");

const toWhatsAppFormat = (phone: string, defaultCountryCode = "62") => {
  const digits = sanitizePhone(phone);
  if (digits.startsWith("+")) return digits.slice(1);
  if (digits.startsWith("0")) return defaultCountryCode + digits.slice(1);
  return digits;
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);

const CarDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addressCopied, setAddressCopied] = useState<boolean>(false);

  // State untuk Modal Zoom Gambar, Player Instance YouTube, & Durasi Video
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string } | null>(null);
  const [playerInstance, setPlayerInstance] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);

  useEffect(() => {
    const fetchCarDetail = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/api/cars/${id}`);
        if (response.data.status === "success") {
          setCar(response.data.data);
        }
      } catch (err: any) {
        console.error("Gagal memuat detail mobil:", err);
        setErrorMessage("Gagal memuat detail mobil atau data tidak ditemukan.");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchCarDetail();
    }
  }, [id]);

  // Interval untuk melacak durasi real-time dari instance player YouTube di dalam kartu
  useEffect(() => {
    let interval: any;
    if (playerInstance && isVideoPlaying) {
      interval = setInterval(() => {
        try {
          const time = playerInstance.getCurrentTime();
          if (typeof time === "number") {
            setCurrentTime(time);
          }
        } catch (e) { }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [playerInstance, isVideoPlaying]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2563EB] mb-4"></div>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Memuat detail kendaraan...</p>
      </div>
    );
  }

  if (!user) {
    window.location.href = '/login';
    return null;
  }

  const extractYoutubeId = (url: string) => {
    const patterns = [
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) return match[1];
    }
    return null;
  };

  const resolveVideoUrl = (url: string) => {
    const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (driveMatch) {
      const fileId = driveMatch[1];
      return `https://drive.google.com/uc?export=download&id=${fileId}`;
    }
    return url;
  };

  if (errorMessage || !car) {
    return (
      <AppLayout user={user} logout={() => { }}>
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-8 max-w-lg mx-auto mt-10">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
            <FiXCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Oops, Terjadi Kesalahan</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">{errorMessage || 'Mobil tidak ditemukan.'}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 py-2.5 bg-[#2563EB] text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  const owner = car.user;
  const personalData = owner?.personal_data;
  const isAvailable = car.status === 'tersedia';

  // Nomor HP pemilik + aksi telepon / WhatsApp
  const ownerPhone = personalData?.phone || "";
  const hasPhone = ownerPhone !== "" && ownerPhone !== "-";

  const openWhatsApp = () => {
    if (!hasPhone) return;
    const waNumber = toWhatsAppFormat(ownerPhone);
    const message = encodeURIComponent(`Halo, saya tertarik untuk menyewa ${car.name}.`);
    window.open(`https://wa.me/${waNumber}?text=${message}`, "_blank", "noopener,noreferrer");
  };

  const rentalApplication = owner?.rental_application;
  const businessName = rentalApplication?.business_name?.toString() || "";
  const businessAddress =
    rentalApplication?.formatted_address?.toString() ||
    rentalApplication?.business_address?.toString() ||
    "";
  const businessLat =
    rentalApplication?.latitude !== undefined && rentalApplication?.latitude !== null
      ? Number(rentalApplication.latitude)
      : null;
  const businessLng =
    rentalApplication?.longitude !== undefined && rentalApplication?.longitude !== null
      ? Number(rentalApplication.longitude)
      : null;
  const hasLocation =
    businessLat !== null && businessLng !== null && !isNaN(businessLat) && !isNaN(businessLng);

  const openInGoogleMaps = () => {
    if (!hasLocation) return;
    const label = encodeURIComponent(car.name || 'Lokasi Usaha');
    const url = `https://www.google.com/maps/search/?api=1&query=${businessLat},${businessLng}&query_place_id=${label}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const openDirections = () => {
    if (!hasLocation) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${businessLat},${businessLng}&mode=d`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyAddress = async () => {
    if (!businessAddress) return;
    try {
      await navigator.clipboard.writeText(businessAddress);
      setAddressCopied(true);
      setTimeout(() => setAddressCopied(false), 2000);
    } catch (err) {
      console.error("Gagal menyalin alamat:", err);
    }
  };

  const youtubeId = car.video_url ? extractYoutubeId(car.video_url) : null;
  const isYoutube = Boolean(youtubeId);

  const handleOpenYouTubeWithTimestamp = () => {
    if (youtubeId) {
      let seconds = currentTime;
      if (playerInstance && typeof playerInstance.getCurrentTime === "function") {
        try {
          seconds = playerInstance.getCurrentTime();
        } catch (e) { }
      }

      const secondsInt = Math.floor(seconds);
      const targetUrl = secondsInt > 1
        ? `https://www.youtube.com/watch?v=${youtubeId}&t=${secondsInt}s`
        : `https://www.youtube.com/watch?v=${youtubeId}`;

      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <AppLayout user={user} logout={() => { }}>
      <div className="max-w-6xl mx-auto pb-12">
        
        {/* ==================== TOMBOL KEMBALI ==================== */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors group"
          >
            <div className="p-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-all">
              <FiArrowLeft size={16} />
            </div>
            Kembali ke Daftar
          </button>
        </div>

        {/* ==================== GAMBAR UTAMA ==================== */}
        <div className="h-72 sm:h-[400px] w-full rounded-3xl overflow-hidden relative shadow-lg bg-slate-100 dark:bg-slate-800 group mb-6">
          {car.image ? (
            <div
              className="w-full h-full cursor-zoom-in relative"
              onClick={() => setZoomImage({ url: getStorageUrl(car.image), title: car.name })}
            >
              <img
                src={getStorageUrl(car.image)}
                alt={car.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-white px-5 py-2.5 rounded-full flex items-center gap-2 backdrop-blur-md text-sm font-semibold shadow-xl">
                  <FiZoomIn size={18} /> Perbesar Foto
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
              <FiTruck size={64} />
            </div>
          )}
          
          {/* Badge Status Mengambang */}
          <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-10">
            <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg backdrop-blur-md ${
              isAvailable ? 'bg-green-500/90 text-white' : 'bg-red-500/90 text-white'
            }`}>
              {isAvailable ? <FiCheckCircle size={14} /> : <FiXCircle size={14} />}
              {car.status}
            </span>
          </div>
        </div>

        {/* ==================== GRID KONTEN UTAMA ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* ==================== KOLOM KIRI (Informasi) ==================== */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Header Info Mobil */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-bold text-[#2563EB] dark:text-blue-400 uppercase tracking-widest mb-1">
                {car.brand}
              </p>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {car.name}
              </h1>
              <div className="flex items-center gap-4 mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <FiUsers className="text-slate-400" /> {car.seats} Kursi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FiCalendar className="text-slate-400" /> Tahun {car.year}
                </span>
              </div>
            </div>

            {/* Harga Sewa */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Informasi Tarif</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Harga Mobil */}
                <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Sewa Mobil / Hari</p>
                  <p className="text-2xl font-black text-[#2563EB] dark:text-blue-400">
                    {formatPrice(car.price_per_day)}
                  </p>
                </div>
                {/* Harga Driver */}
                <div className="p-4 rounded-2xl bg-orange-50/50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/30">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Jasa Driver / Hari (Opsional)</p>
                  <p className="text-2xl font-black text-[#F97316] dark:text-orange-400">
                    {formatPrice(car.driver_price_per_day || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Spesifikasi */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <FiSettings className="text-[#2563EB] dark:text-blue-400" /> Spesifikasi Kendaraan
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8">
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiInfo size={16} /></div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Plat Nomor</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{car.plate_number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiSettings size={16} /></div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Tipe Mesin</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{car.engine_type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiDroplet size={16} /></div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Spesifikasi BBM</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{car.fuel_spec || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiUsers size={16} /></div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Kapasitas</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{car.seats} Kursi</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiCalendar size={16} /></div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Tahun</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{car.year}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Video Review */}
            {car.video_url && (
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <FiPlayCircle className="text-[#2563EB] dark:text-blue-400" /> Video Review
                </h3>
                {isYoutube ? (
                  <div className="space-y-3">
                    <div className="relative w-full pt-[56.25%] rounded-2xl overflow-hidden bg-black shadow-md">
                      <YouTube
                        videoId={youtubeId as string}
                        opts={{ height: '100%', width: '100%', playerVars: { autoplay: 0 } }}
                        onReady={(event) => setPlayerInstance(event.target)}
                        onPlay={() => setIsVideoPlaying(true)}
                        onPause={() => setIsVideoPlaying(false)}
                        onEnd={() => setIsVideoPlaying(false)}
                        className="absolute top-0 left-0 w-full h-full"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleOpenYouTubeWithTimestamp}
                        className="inline-flex items-center gap-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <FiExternalLink size={14} />
                        Tonton di YouTube {currentTime > 1 ? `(Lanjutkan di ${Math.floor(currentTime / 60)}:${(Math.floor(currentTime % 60)).toString().padStart(2, '0')})` : ''}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative w-full rounded-2xl overflow-hidden bg-black shadow-md">
                    <video
                      src={resolveVideoUrl(car.video_url)}
                      controls
                      className="w-full max-h-[400px] object-contain mx-auto"
                    >
                      Browser Anda tidak mendukung pemutar video ini.
                    </video>
                  </div>
                )}
              </div>
            )}

            {/* Deskripsi */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <FiFileText className="text-[#2563EB] dark:text-blue-400" /> Deskripsi
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                {car.description || 'Tidak ada deskripsi tambahan untuk kendaraan ini.'}
              </p>
            </div>

            {/* Peta Lokasi Usaha */}
            {(hasLocation || businessName || businessAddress) && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="p-6 pb-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FiMap className="text-[#F97316]" /> Lokasi Usaha
                  </h3>
                  {businessName && (
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-400 mt-1">{businessName}</p>
                  )}
                </div>

                {hasLocation && (
                  <div className="relative h-[320px] w-full border-y border-slate-100 dark:border-slate-800 group z-0">
                    <MapContainer
                      key={`${businessLat}-${businessLng}`}
                      center={[businessLat as number, businessLng as number]}
                      zoom={16}
                      zoomControl={false}
                      scrollWheelZoom={true}
                      style={{ height: "100%", width: "100%" }}
                      className="z-0"
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <ZoomControl position="bottomright" />
                      <Marker position={[businessLat as number, businessLng as number]}>
                        <Popup>
                          <div className="text-xs">
                            <p className="font-bold text-slate-800">{businessName || "Lokasi Usaha"}</p>
                            {businessAddress && <p className="text-slate-600 mt-1">{businessAddress}</p>}
                          </div>
                        </Popup>
                      </Marker>
                    </MapContainer>

                    {/* Tombol Aksi Peta */}
                    <div className="absolute top-4 left-4 z-[400] flex gap-2">
                      <button
                        onClick={openInGoogleMaps}
                        className="inline-flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-2 rounded-xl shadow-md text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:text-[#2563EB] dark:hover:text-blue-400 transition-all border border-slate-200 dark:border-slate-700"
                      >
                        <FiExternalLink size={14} /> Google Maps
                      </button>
                      <button
                        onClick={openDirections}
                        className="inline-flex items-center gap-1.5 bg-[#2563EB] px-3 py-2 rounded-xl shadow-md text-xs font-semibold text-white hover:bg-blue-700 transition-all"
                      >
                        <FiNavigation size={14} /> Rute
                      </button>
                    </div>
                  </div>
                )}

                {businessAddress && (
                  <div className="p-6 pt-4">
                    <div className="flex items-start justify-between gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                      <div className="flex items-start gap-3">
                        <FiMapPin className="mt-0.5 text-[#2563EB] flex-shrink-0" size={18} />
                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Alamat Lengkap</p>
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                            {businessAddress}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handleCopyAddress}
                        title="Salin alamat"
                        className="flex-shrink-0 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-[#2563EB] hover:border-[#2563EB]/30 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-all shadow-sm"
                      >
                        {addressCopied ? <FiCheck size={16} className="text-green-600" /> : <FiCopy size={16} />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ==================== KOLOM KANAN (Pemilik & Booking) ==================== */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                  <FiUser className="text-[#2563EB] dark:text-blue-400" /> Informasi Pemilik
                </h3>
                
                <div className="space-y-5">
                  {/* Profil Singkat */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[#2563EB] to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                      {owner?.name?.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{owner?.name || 'Administrator'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Pemilik / Perental</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 my-2"></div>

                  {/* Email */}
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiMail size={16} /></div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-400">Email</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{owner?.email || '-'}</p>
                    </div>
                  </div>

                  {/* Nomor HP */}
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0"><FiPhone size={16} /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-medium text-slate-400">Nomor HP</p>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{ownerPhone || '-'}</p>
                    </div>
                    
                    {hasPhone && (
                      <div className="flex gap-1.5">
                        <a
                          href={`tel:${sanitizePhone(ownerPhone)}`}
                          title="Telepon"
                          className="md:hidden p-2 rounded-full bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
                        >
                          <FiPhone size={16} />
                        </a>
                        <button
                          type="button"
                          onClick={openWhatsApp}
                          title="Chat via WhatsApp"
                          className="p-2 rounded-full bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors cursor-pointer"
                        >
                          <FaWhatsapp size={18} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Alamat */}
                  {personalData?.address && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-400 shrink-0 mt-0.5"><FiLocation size={16} /></div>
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">Alamat</p>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                          {personalData.address}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tombol Booking */}
                <div className="mt-8">
                  <button
                    disabled={!isAvailable}
                    onClick={() => navigate(`/cars/${car.id}/book`, { state: { carData: car } })}
                    className={`w-full py-4 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 ${
                      isAvailable
                        ? 'bg-[#2563EB] hover:bg-blue-700 text-white shadow-blue-500/30 cursor-pointer hover:-translate-y-0.5'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <FiTruck size={20} />
                    {isAvailable ? 'Sewa Mobil Ini' : 'Sedang Tidak Tersedia'}
                  </button>
                  <p className="text-center text-[11px] text-slate-400 mt-3">
                    Anda akan diarahkan ke halaman formulir pemesanan.
                  </p>
                </div>
              </div>
              
            </div>
          </div>
        </div>
      </div>

      {/* ==================== MODAL ZOOM GAMBAR ==================== */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div className="absolute top-4 left-6 right-6 flex justify-between items-center text-white z-10">
            <span className="text-sm font-semibold tracking-wide bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
              {zoomImage.title}
            </span>
            <button
              onClick={() => setZoomImage(null)}
              className="p-2.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            >
              <FiX size={20} />
            </button>
          </div>
          <div
            className="relative max-w-5xl max-h-[85vh] overflow-auto flex items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomImage.url}
              alt={zoomImage.title}
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl transition-transform duration-200"
            />
          </div>
          <p className="text-white/50 text-xs mt-6">Klik di luar gambar atau tombol X untuk menutup</p>
        </div>
      )}
    </AppLayout>
  );
};

export default CarDetail;