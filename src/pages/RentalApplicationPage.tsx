import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiInfo,
  FiShoppingBag,
  FiMapPin,
  FiSend,
  FiMessageSquare,
  FiCompass,
  FiCrosshair,
  FiArrowLeft
} from "react-icons/fi";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";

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

interface LocationPickerProps {
  position: [number, number];
  onPositionChange: (lat: number, lng: number) => void;
}

const LocationMarker: React.FC<LocationPickerProps> = ({ position, onPositionChange }) => {
  const map = useMapEvents({
    click(e) {
      onPositionChange(e.latlng.lat, e.latlng.lng);
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return (
    <Marker
      position={position}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const coord = marker.getLatLng();
          onPositionChange(coord.lat, coord.lng);
        },
      }}
    />
  );
};

export const RentalApplicationPage: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate(); // 🟢 Tambahan untuk tombol kembali

  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [formattedAddress, setFormattedAddress] = useState("");

  // Koordinat default (diarahkan ke sekitar Batam / titik awal)
  const [latitude, setLatitude] = useState<number>(1.1301);
  const [longitude, setLongitude] = useState<number>(104.053);
  const [hasSelectedLocation, setHasSelectedLocation] = useState<boolean>(false);

  const [status, setStatus] = useState<string>("pending");
  const [adminNotes, setAdminNotes] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Ref ke instance peta Leaflet
  const mapRef = useRef<L.Map | null>(null);

  const fetchApplicationStatus = async () => {
    setIsLoading(true);
    try {
      const response = await api.get("/api/rental-application");
      const appData = response.data.data;

      if (appData) {
        setBusinessName(appData.business_name || "");
        setBusinessAddress(appData.business_address || "");
        setFormattedAddress(appData.formatted_address || "");
        setStatus(appData.status || "pending");
        setAdminNotes(appData.admin_notes || null);

        if (appData.latitude && appData.longitude) {
          setLatitude(Number(appData.latitude));
          setLongitude(Number(appData.longitude));
          setHasSelectedLocation(true);
        }
      }
    } catch (err: any) {
      console.error("Error fetch application:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchApplicationStatus();
    }
  }, [authLoading, user]);

  const handleMapLocationChange = async (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setHasSelectedLocation(true);
    setIsGeocoding(true);

    try {
      const response = await api.get(`/api/rental-application/reverse-geocode`, {
        params: { latitude: lat, longitude: lng }
      });

      const data = response.data.data;
      if (data && data.formatted_address) {
        setFormattedAddress(data.formatted_address);
        setBusinessAddress(data.formatted_address);
      }
    } catch (err: any) {
      console.error("Gagal melakukan reverse geocode:", err.response || err);
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleGetCurrentLocation = () => {
    setLocationError(null);

    if (!("geolocation" in navigator)) {
      setLocationError("Browser Anda tidak mendukung fitur lokasi.");
      return;
    }

    setIsLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: lat, longitude: lng } = position.coords;
        mapRef.current?.flyTo([lat, lng], 16);
        setIsLocating(false);
        handleMapLocationChange(lat, lng);
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Layanan lokasi tidak tersedia saat ini.");
            break;
          case error.TIMEOUT:
            setLocationError("Waktu permintaan lokasi habis. Coba lagi.");
            break;
          default:
            setLocationError("Gagal mendapatkan lokasi GPS.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!hasSelectedLocation) {
      alert("Silakan tandai lokasi usaha Anda terlebih dahulu di peta.");
      return;
    }

    if (!businessAddress.trim()) {
      alert("Alamat usaha wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/api/rental-application", {
        business_name: businessName,
        business_address: businessAddress,
        formatted_address: formattedAddress,
        latitude: latitude,
        longitude: longitude,
      });

      if (response.status === 200 || response.status === 201) {
        alert("Pengajuan perental berhasil dikirim!");
        fetchApplicationStatus();
      }
    } catch (err: any) {
      console.error("Gagal mengirim pengajuan:", err);
      const resData = err.response?.data;
      let msg = resData?.message || "Gagal mengirim pengajuan.";
      if (resData?.errors?.personal_data) {
        msg = resData.errors.personal_data[0];
      }
      if (resData?.errors?.latitude) {
        msg = resData.errors.latitude[0];
      }
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "approved":
        return "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/50";
      case "rejected":
        return "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50";
      default:
        return "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800/50";
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "approved":
        return <FiCheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />;
      case "rejected":
        return <FiXCircle className="w-6 h-6 text-red-600 dark:text-red-400" />;
      default:
        return <FiClock className="w-6 h-6 text-orange-600 dark:text-orange-400" />;
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case "approved": return "Disetujui";
      case "rejected": return "Ditolak";
      default: return "Menunggu Peninjauan";
    }
  };

  const getStatusDescription = () => {
    switch (status) {
      case "approved":
        return "Selamat! Pengajuan Anda telah disetujui sebagai perental. Anda kini memiliki akses untuk mengelola kendaraan dan pesanan.";
      case "rejected":
        return "Pengajuan Anda ditolak oleh admin. Silakan periksa catatan di bawah dan ajukan kembali dengan data yang valid.";
      default:
        return "Pengajuan Anda sedang ditinjau oleh Admin. Mohon tunggu konfirmasi selanjutnya.";
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />;
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  // Helper classes
  const inputClass = "w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all font-medium";
  const labelClass = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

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

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Pengajuan Perental
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Daftarkan diri Anda sebagai pemilik rental resmi untuk mulai menyewakan kendaraan.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#2563EB] mb-4"></div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Memuat data pengajuan...</p>
          </div>
        ) : (
          <div className="space-y-6">

            {/* ==================== STATUS CARD ==================== */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl border ${getStatusColor()}`}>
                      {getStatusIcon()}
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">Status Pengajuan</span>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{getStatusLabel()}</h3>
                    </div>
                  </div>

                  <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border self-start sm:self-auto ${getStatusColor()}`}>
                    {status}
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl">
                  {getStatusDescription()}
                </p>

                {adminNotes && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800/50 space-y-2">
                    <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold text-xs">
                      <FiMessageSquare size={14} />
                      <span>Catatan dari Admin</span>
                    </div>
                    <p className="text-sm text-blue-800 dark:text-blue-300">{adminNotes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* ==================== INFO ALERT ==================== */}
            <div className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800/50 flex items-start gap-4">
              <div className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0">
                <FiInfo size={20} />
              </div>
              <p className="text-sm text-blue-900 dark:text-blue-300 leading-relaxed">
                Pastikan Anda sudah melengkapi <strong>Foto KTP</strong> dan <strong>Foto SIM</strong> di menu Profil sebelum mengirim pengajuan ini agar disetujui oleh Admin.
              </p>
            </div>

            {/* ==================== FORM ==================== */}
            <form onSubmit={handleSubmitApplication} className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-[#2563EB] dark:text-blue-400 font-bold text-sm">
                <FiShoppingBag size={18} />
                <span>Data Usaha Rental</span>
              </div>

              {/* Nama Usaha */}
              <div>
                <label className={labelClass}>Nama Usaha Rental (Opsional)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-slate-500">
                    <FiShoppingBag size={16} />
                  </span>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Contoh: Maju Jaya Rent Car"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Peta Interaktif Leaflet */}
              <div className="space-y-2">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                    Tandai Lokasi Usaha di Peta <span className="text-red-500">*</span>
                  </label>

                  <div className="flex items-center gap-3">
                    {isGeocoding && (
                      <span className="text-xs text-[#2563EB] dark:text-blue-400 animate-pulse flex items-center gap-1.5 font-medium">
                        <FiCompass className="animate-spin" size={14} /> Mengambil alamat...
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleGetCurrentLocation}
                      disabled={isLocating}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-lg"
                    >
                      {isLocating ? (
                        <>
                          <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                          Mencari...
                        </>
                      ) : (
                        <>
                          <FiCrosshair size={14} /> Lokasi Saya
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                  Klik di peta, geser marker, atau gunakan tombol "Lokasi Saya" untuk menentukan lokasi usaha Anda.
                </p>

                {locationError && (
                  <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/50 rounded-lg px-3 py-2 mb-2 font-medium">
                    {locationError}
                  </p>
                )}

                <div className="h-72 w-full rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 z-0 relative shadow-inner">
                  <MapContainer
                    ref={mapRef}
                    center={[latitude, longitude]}
                    zoom={14}
                    scrollWheelZoom={false}
                    style={{ height: "100%", width: "100%" }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <LocationMarker
                      position={[latitude, longitude]}
                      onPositionChange={handleMapLocationChange}
                    />
                  </MapContainer>
                </div>

                {hasSelectedLocation && (
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg inline-block mt-2">
                    Koordinat: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </p>
                )}
              </div>

              {/* Alamat Usaha */}
              <div>
                <label className={labelClass}>Alamat Usaha / Domisili <span className="text-red-500">*</span></label>
                <div className="relative">
                  <span className="absolute top-3.5 left-3.5 pointer-events-none text-slate-400 dark:text-slate-500">
                    <FiMapPin size={16} />
                  </span>
                  <textarea
                    rows={3}
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    placeholder="Alamat akan terisi otomatis saat Anda menandai peta, atau dapat diisi manual..."
                    required
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all font-medium resize-none"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <FiSend size={18} />
                  )}
                  {isSubmitting ? "Mengirim..." : "Kirim / Perbarui Pengajuan"}
                </button>
              </div>
            </form>

          </div>
        )}

      </div>
    </AppLayout>
  );
};

export default RentalApplicationPage;