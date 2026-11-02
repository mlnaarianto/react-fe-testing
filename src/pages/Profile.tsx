import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { useAuth } from "../hooks/useAuth";
import { AppLayout } from "../layouts/AppLayout";
import api from "../lib/axios";
import {
  FiUser,
  FiCalendar,
  FiSave,
  FiCheckCircle,
  FiUploadCloud,
  FiCreditCard,
  FiFileText,
  FiZoomIn,
  FiX,
  FiEdit2,
  FiMail,
  FiMapPin
} from "react-icons/fi";

/**
 * Normalisasi nomor HP dari server ke format internasional (E.164).
 */
const normalizePhone = (raw?: string): string => {
  if (!raw) return "";
  const cleaned = raw.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0")) return "+62" + cleaned.slice(1);
  if (cleaned.startsWith("62")) return "+" + cleaned;
  return cleaned;
};

const Profile: React.FC = () => {
  const { user, logout, fetchUser } = useAuth();

  // State Form Utama
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [address, setAddress] = useState("");

  // State Form SIM
  const [simNumber, setSimNumber] = useState("");
  const [simType, setSimType] = useState("");
  const [simExpiredDate, setSimExpiredDate] = useState("");

  // State File & Preview URL untuk KTP & SIM
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [ktpPreview, setKtpPreview] = useState<string | null>(null);

  const [simFile, setSimFile] = useState<File | null>(null);
  const [simPreview, setSimPreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  // State untuk Modal Zoom Gambar Fullscreen
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string } | null>(null);

  // State untuk mendeteksi jika foto profil Google broken
  const [avatarError, setAvatarError] = useState(false);

  // Sync state ketika data user berubah / termuat dari API
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");

      const personal = (user as any).personal_data || {};
      setPhone(normalizePhone(personal.phone));
      setBirthDate(personal.birth_date ? personal.birth_date.split("T")[0] : "");
      setAddress(personal.address || "");

      setSimNumber(personal.sim_number || "");
      setSimType(personal.sim_type || "");
      setSimExpiredDate(personal.sim_expired_date ? personal.sim_expired_date.split("T")[0] : "");

      if (personal.ktp_image) setKtpPreview(personal.ktp_image);
      if (personal.sim_image) setSimPreview(personal.sim_image);
    }
  }, [user]);

  if (!user) {
    return null;
  }

  // Handle pilih file KTP
  const handleKtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setKtpFile(file);
      setKtpPreview(URL.createObjectURL(file));
    }
  };

  // Handle pilih file SIM
  const handleSimChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSimFile(file);
      setSimPreview(URL.createObjectURL(file));
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validasi nomor HP (format internasional)
    if (!phone || !isValidPhoneNumber(phone)) {
      Swal.fire({
        icon: "warning",
        title: "Nomor HP tidak valid",
        text: "Periksa kembali nomor HP dan kode negaranya.",
        confirmButtonColor: "#2563EB",
      });
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("_method", "PATCH");
      formData.append("name", name);
      formData.append("phone", phone); // sudah E.164 (+62...)
      formData.append("birth_date", birthDate);
      formData.append("address", address);
      formData.append("sim_number", simNumber);
      formData.append("sim_type", simType);
      formData.append("sim_expired_date", simExpiredDate);

      if (ktpFile) {
        formData.append("ktp", ktpFile);
      }

      if (simFile) {
        formData.append("sim_image", simFile);
      }

      await api.post("/api/user", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      await fetchUser();

      Swal.fire({
        icon: "success",
        title: "Berhasil!",
        text: "Data personal & SIM berhasil disimpan.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err: any) {
      const data = err.response?.data;
      const validationMessages = data?.errors
        ? Object.values(data.errors).flat().join("\n")
        : null;

      Swal.fire({
        icon: "error",
        title: "Gagal",
        text:
          validationMessages ||
          data?.message ||
          "Terjadi kesalahan saat memperbarui profil.",
        confirmButtonColor: "#2563EB",
      });
    } finally {
      setLoading(false);
    }
  };

  // Helper class untuk input
  const inputClass = "w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#2563EB]/10 dark:focus:ring-blue-500/20 focus:border-[#2563EB] dark:focus:border-blue-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all font-medium";
  const inputSimClass = "w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-[#F97316]/10 dark:focus:ring-orange-500/20 focus:border-[#F97316] dark:focus:border-orange-500 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-all font-medium";
  const labelClass = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
  const disabledInputClass = "w-full px-4 py-3 bg-slate-100 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500 dark:text-slate-500 cursor-not-allowed font-medium";

  return (
    <AppLayout user={user} logout={logout}>
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        
        {/* ==================== HEADER ==================== */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Lengkapi Data & SIM
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola informasi akun, verifikasi data personal, dan dokumen SIM Anda.
          </p>
        </div>

        <form onSubmit={handleUpdateProfile}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* ==================== KOLOM KIRI (Profil & KTP) ==================== */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* Kartu Profil */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center text-center">
                <div
                  className="relative mb-4 group cursor-pointer"
                  onClick={() =>
                    user.avatar && !avatarError && setZoomImage({ url: user.avatar, title: "Foto Profil" })
                  }
                >
                  {user.avatar && !avatarError ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      onError={() => setAvatarError(true)}
                      className="w-24 h-24 rounded-full object-cover border-4 border-[#2563EB] shadow-md transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gradient-to-r from-[#2563EB] to-indigo-600 flex items-center justify-center text-white text-3xl font-bold shadow-md">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {user.avatar && !avatarError && (
                    <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <FiZoomIn className="text-white h-6 w-6" />
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 h-5 w-5 bg-emerald-500 rounded-full border-4 border-white dark:border-slate-900"></span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{user.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{user.email}</p>

                <div className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 rounded-xl text-xs font-semibold mb-6 border border-blue-100 dark:border-blue-800/50">
                  <FiCheckCircle className="h-4 w-4" />
                  Akun Terverifikasi
                </div>

                <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-4 text-left space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Metode Masuk</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 uppercase">
                      {user.login_type || "Google"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">ID Pengguna</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">#{user.id}</span>
                  </div>
                </div>
              </div>

              {/* Kartu Upload KTP */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FiCreditCard className="text-[#2563EB]" /> Foto KTP
                  </h4>
                  {ktpPreview && (
                    <span className="px-2 py-0.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-md text-[10px] font-bold uppercase">
                      Terupload
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Wajib diupload, pastikan foto jelas dan tidak buram.
                </p>

                <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-center hover:border-[#2563EB] dark:hover:border-blue-500 transition-colors bg-slate-50 dark:bg-slate-800/40">
                  {ktpPreview ? (
                    <div className="relative group">
                      <img
                        src={ktpPreview}
                        alt="KTP Preview"
                        className="w-full h-36 object-cover rounded-xl mb-1 cursor-pointer"
                        onClick={() => setZoomImage({ url: ktpPreview, title: "Foto KTP" })}
                      />
                      <div className="absolute top-2 right-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setZoomImage({ url: ktpPreview, title: "Foto KTP" })}
                          className="p-2 bg-black/60 text-white rounded-lg hover:bg-black/85 transition-colors backdrop-blur-sm"
                          title="Perbesar Foto"
                        >
                          <FiZoomIn size={14} />
                        </button>
                        <label
                          className="p-2 bg-black/60 text-white rounded-lg hover:bg-black/85 transition-colors cursor-pointer backdrop-blur-sm"
                          title="Ganti Foto"
                        >
                          <FiEdit2 size={14} />
                          <input type="file" accept="image/*" onChange={handleKtpChange} className="hidden" />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center py-6">
                      <FiUploadCloud className="h-8 w-8 text-slate-400 mb-2" />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Upload KTP</span>
                      <input type="file" accept="image/*" onChange={handleKtpChange} className="hidden" />
                    </label>
                  )}
                </div>
              </div>

            </div>

            {/* ==================== KOLOM KANAN (Form Data) ==================== */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Form Data Personal */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-[#2563EB] dark:text-blue-400 rounded-lg">
                    <FiUser className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Data Personal & Akun</h3>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelClass}>Nama (Dari Google)</label>
                      <input type="text" value={name} disabled className={disabledInputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Email</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                          <FiMail size={16} />
                        </span>
                        <input type="email" value={email} disabled className={`${disabledInputClass} pl-10`} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelClass}>Nomor HP / WhatsApp</label>
                      <div className="phone-input-wrapper">
                        <PhoneInput
                          international
                          defaultCountry="ID"
                          countryCallingCodeEditable={false}
                          value={phone}
                          onChange={(value) => setPhone(value || "")}
                          placeholder="Contoh: 812 3456 7890"
                        />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>Tanggal Lahir</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                          <FiCalendar size={16} />
                        </span>
                        <input
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className={`${inputClass} pl-10`}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Alamat Lengkap</label>
                    <div className="relative">
                      <span className="absolute top-3.5 left-3.5 flex items-center text-slate-400 pointer-events-none">
                        <FiMapPin size={16} />
                      </span>
                      <textarea
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Masukkan alamat domisili saat ini"
                        className={`${inputClass} pl-10 resize-none`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Form SIM */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <div className="p-2 bg-orange-50 dark:bg-orange-900/30 text-[#F97316] dark:text-orange-400 rounded-lg">
                    <FiFileText className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Informasi SIM (Driver / Penyewa)</h3>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelClass}>Nomor SIM</label>
                      <input
                        type="text"
                        value={simNumber}
                        onChange={(e) => setSimNumber(e.target.value)}
                        placeholder="Masukkan nomor SIM"
                        className={inputSimClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Golongan SIM</label>
                      <input
                        type="text"
                        value={simType}
                        onChange={(e) => setSimType(e.target.value)}
                        placeholder="Contoh: A, C, B1"
                        className={inputSimClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Masa Berlaku SIM</label>
                    <input
                      type="date"
                      value={simExpiredDate}
                      onChange={(e) => setSimExpiredDate(e.target.value)}
                      className={inputSimClass}
                    />
                  </div>

                  {/* Upload Foto SIM */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">Foto SIM</label>
                      {simPreview && (
                        <span className="px-2 py-0.5 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-md text-[10px] font-bold uppercase">
                          Terupload
                        </span>
                      )}
                    </div>
                    <div className="relative border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-center hover:border-[#F97316] dark:hover:border-orange-500 transition-colors bg-slate-50 dark:bg-slate-800/40">
                      {simPreview ? (
                        <div className="relative group">
                          <img
                            src={simPreview}
                            alt="SIM Preview"
                            className="w-full h-40 object-cover rounded-xl mb-1 cursor-pointer"
                            onClick={() => setZoomImage({ url: simPreview, title: "Foto SIM" })}
                          />
                          <div className="absolute top-2 right-2 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setZoomImage({ url: simPreview, title: "Foto SIM" })}
                              className="p-2 bg-black/60 text-white rounded-lg hover:bg-black/85 transition-colors backdrop-blur-sm"
                              title="Perbesar Foto"
                            >
                              <FiZoomIn size={14} />
                            </button>
                            <label
                              className="p-2 bg-black/60 text-white rounded-lg hover:bg-black/85 transition-colors cursor-pointer backdrop-blur-sm"
                              title="Ganti Foto"
                            >
                              <FiEdit2 size={14} />
                              <input type="file" accept="image/*" onChange={handleSimChange} className="hidden" />
                            </label>
                          </div>
                        </div>
                      ) : (
                        <label className="cursor-pointer flex flex-col items-center py-6">
                          <FiUploadCloud className="h-8 w-8 text-slate-400 mb-2" />
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Upload Foto SIM</span>
                          <input type="file" accept="image/*" onChange={handleSimChange} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tombol Simpan */}
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm px-8 py-4 rounded-xl shadow-md shadow-blue-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <FiSave className="h-5 w-5" />
                  <span>{loading ? "Menyimpan..." : "Simpan Data"}</span>
                </button>
              </div>

            </div>
          </div>
        </form>

        {/* MODAL ZOOM / PREVIEW GAMBAR FULLSCREEN */}
        {zoomImage && (
          <div
            className="fixed inset-0 z-[9999] bg-slate-900/90 dark:bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fadeIn"
            onClick={() => setZoomImage(null)}
          >
            <div className="absolute top-4 left-6 right-6 flex justify-between items-center text-white">
              <span className="text-sm font-bold tracking-wide bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
                {zoomImage.title}
              </span>
              <button
                onClick={() => setZoomImage(null)}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                title="Tutup"
              >
                <FiX size={20} />
              </button>
            </div>

            <div
              className="relative max-w-4xl max-h-[80vh] overflow-auto flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={zoomImage.url}
                alt={zoomImage.title}
                className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl transition-transform duration-200 cursor-zoom-in hover:scale-105"
              />
            </div>
            <p className="text-white/60 text-xs mt-6 font-medium">Klik di luar gambar atau tombol X untuk menutup</p>
          </div>
        )}

      </div>

      {/* Custom CSS untuk Styling PhoneInput agar selaras dengan Tailwind */}
      <style>
        {`
          .phone-input-wrapper .PhoneInput {
            display: flex;
            align-items: center;
            background-color: rgb(248 250 252);
            border: 1px solid rgb(226 232 240);
            border-radius: 0.75rem;
            padding: 0.65rem 1rem;
            transition: all 0.2s;
          }
          .dark .phone-input-wrapper .PhoneInput {
            background-color: rgba(30, 41, 59, 0.6);
            border-color: rgb(51 65 85);
          }
          .phone-input-wrapper .PhoneInput:focus-within {
            outline: none;
            border-color: #2563EB;
            box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.1);
          }
          .dark .phone-input-wrapper .PhoneInput:focus-within {
            border-color: #3b82f6;
            box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
          }
          .phone-input-wrapper .PhoneInputInput {
            background: transparent;
            border: none;
            outline: none;
            font-size: 0.875rem;
            color: rgb(30 41 59);
            font-weight: 500;
            margin-left: 0.5rem;
          }
          .dark .phone-input-wrapper .PhoneInputInput {
            color: rgb(241 245 249);
          }
          .phone-input-wrapper .PhoneInputInput::placeholder {
            color: rgb(148 163 184);
          }
        `}
      </style>
    </AppLayout>
  );
};

export default Profile;