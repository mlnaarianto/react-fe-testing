# RentalCar Web (React)

Aplikasi web untuk layanan rental mobil. Frontend ini berpasangan dengan backend Laravel (Sanctum, Reverb, FCM) dan aplikasi mobile Flutter yang memakai backend yang sama.

## Fitur

- Login dengan Google (OAuth lewat backend)
- Daftar, detail, tambah, dan ubah mobil
- Pemesanan mobil (lepas kunci atau dengan driver) dan riwayat pemesanan
- Pembayaran QRIS dan konfirmasi tunai (COD) oleh perental
- Penugasan driver dan halaman tugas driver
- Chat real-time (Laravel Reverb) antara penyewa, perental, driver, dan admin CS
- Notifikasi: badge real-time dan push notification web (Firebase Cloud Messaging)
- Pengajuan menjadi perental
- Tampilan menyesuaikan role: Penyewa, Driver, Perental, Super Admin

## Teknologi

- React, TypeScript, Vite
- React Router
- Axios
- Tailwind CSS
- Laravel Echo + Pusher protocol (Reverb)
- Firebase Cloud Messaging
- SweetAlert2

## Prasyarat

- Node.js (versi LTS terbaru) dan npm
- Backend Laravel yang sedang berjalan, lengkap dengan Reverb
- Project Firebase dengan Web App terdaftar (untuk push notification)

## Menjalankan di Lokal

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Backend saat ini mengarahkan redirect login Google ke `http://localhost:3000`, jadi jalankan dev server di port 3000 (atur di `vite.config.ts` atau jalankan dengan `npm run dev -- --port 3000`).

Perintah lain yang tersedia ada di bagian `scripts` pada `package.json` (umumnya `build`, `lint`, dan `preview`).

## Environment Variables

Semua variabel diawali `VITE_` dan dibaca lewat `import.meta.env`. Contoh lengkap ada di `.env.example`.

| Variabel | Keterangan |
|---|---|
| `VITE_API_URL` | URL dasar backend Laravel (tanpa slash di akhir) |
| `VITE_REVERB_APP_KEY` | App key Reverb |
| `VITE_REVERB_HOST` | Host WebSocket Reverb |
| `VITE_REVERB_PORT` | Port WebSocket Reverb |
| `VITE_REVERB_SCHEME` | `http` atau `https` |
| `VITE_FIREBASE_API_KEY` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_AUTH_DOMAIN` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_PROJECT_ID` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_STORAGE_BUCKET` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_APP_ID` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_MEASUREMENT_ID` | Konfigurasi Firebase Web App |
| `VITE_FIREBASE_VAPID_KEY` | VAPID key untuk Web Push |

Jangan commit `.env.local`.

## Alur Autentikasi

Frontend memakai token Bearer, bukan cookie/sesi (mode stateful Sanctum tidak dipakai).

1. Pengguna menekan "Masuk dengan Google" dan diarahkan ke `${VITE_API_URL}/auth/google`.
2. Setelah login, backend mengarahkan balik ke `/dashboard#access_token=...&refresh_token=...&expires_in=...`.
3. `captureTokensFromHash()` (dipanggil di `main.tsx` sebelum render) menyimpan token ke Session Storage lalu menghapus hash dari URL.
4. `AuthContext` memuat data pengguna lewat `GET /api/user` dan menjadi satu-satunya sumber state autentikasi.

### Refresh token

Semua request backend wajib lewat instance `api` di `src/lib/axios.ts`, yang menangani:

- **Pasang Bearer otomatis** dari `tokenStorage`.
- **Refresh proaktif:** kalau sisa umur access token kurang dari 30 detik, token diperbarui sebelum request dikirim.
- **Refresh reaktif:** kalau backend membalas 401, refresh dilakukan sekali lalu request diulang.
- **Single-flight:** request paralel menunggu satu refresh yang sama.
- **Pembedaan hasil:** sukses, sesi mati (refresh membalas 401, pengguna dikeluarkan), atau gagal sementara (jaringan/5xx, pengguna tidak dikeluarkan).
- **Sesi berakhir:** handler dari `AuthContext` memutus WebSocket, membersihkan token, lalu mengarahkan ke `/login`.

Aturan penting:

- Jangan memakai `fetch` atau `axios` mentah untuk memanggil backend. Gunakan `import api from "../lib/axios"`.
- Jangan mengakses token langsung dari storage. Semua akses lewat `src/lib/tokenStorage.ts`.
- Jangan membuat instance Echo baru. Pakai `src/lib/echo.ts`, yang authorizer-nya memakai `api` sehingga selalu memakai token terbaru.

Rencana Fase 2: refresh token dipindah ke cookie httpOnly dan access token disimpan di memory. Karena akses storage sudah terpusat, perubahan di sisi React hanya menyentuh `tokenStorage.ts`.

## Struktur Folder

```
src/
  components/    Navbar, Sidebar, Footer
  context/       AuthContext (state autentikasi tunggal)
  hooks/         useAuth (re-export dari AuthContext)
  layouts/       AppLayout
  lib/
    axios.ts         instance api + interceptor refresh token
    tokenStorage.ts  satu-satunya pintu akses token
    echo.ts          koneksi Reverb + disconnectEcho()
    firebase.ts      FCM web (requestForToken, removeFcmToken)
    url.ts           helper getStorageUrl
  pages/         Login, Dashboard, CarPage, CarDetail, CarAddPage,
                 CarBookingPage, HistoryPage, RentalsBookingPage,
                 DriverBookingsPage, ChatPage, NotificationPage,
                 Profile, RentalApplicationPage
public/
  firebase-messaging-sw.js   service worker FCM
```

## Route

| Path | Halaman |
|---|---|
| `/login` | Login |
| `/dashboard` | Dashboard |
| `/cars` | Daftar mobil |
| `/cars/:id` | Detail mobil |
| `/cars/:id/book` | Pemesanan mobil |
| `/cars/:id/edit`, `/car-add` | Tambah/ubah mobil |
| `/history` | Riwayat pemesanan |
| `/rentals-bookings` | Kelola pesanan dan driver (Perental/Super Admin) |
| `/driver-bookings` | Tugas penugasan (Driver) |
| `/chat` | Chat (`?room=&receiver_id=&name=`) |
| `/notifications` | Notifikasi |
| `/profile` | Profil |
| `/rental-application` | Pengajuan perental |

Semua route selain `/login` dilindungi `ProtectedRoute`.

## Chat

- Chat Admin (CS): room `room_user_{email}`, `receiver_id` diambil dari `GET /api/support-agent` (user dengan permission `ReceiveSupportChat`).
- Penyewa ke Perental: `room_rental_{perentalId}_user_{penyewaId}`.
- Driver ke Perental: `room_rental_{perentalId}_driver_{driverId}`.
- `ChatPage` menolak dibuka tanpa `receiver_id` yang valid, supaya notifikasi tidak salah alamat.

## Pengujian Manual Alur Token

Atur `SANCTUM_ACCESS_TTL=1` (menit) di backend lalu `php artisan config:clear`, kemudian cek:

1. Login lalu reload: tetap login.
2. Tunggu 35 detik: refresh proaktif jalan tanpa 401.
3. Lima request paralel setelah kedaluwarsa: hanya satu `POST /api/auth/refresh`.
4. Hapus baris refresh token di database: request berikutnya mengarah ke `/login`.
5. Matikan backend sebentar: pengguna tidak ter-logout.
6. Chat tetap real-time dan `POST /broadcasting/auth` membalas 200.
7. Logout: Session Storage kosong, WebSocket tertutup, token FCM terhapus.

Kembalikan `SANCTUM_ACCESS_TTL` ke nilai normal (15) setelah selesai.

## Lint dan Pengecekan Tipe

```bash
npx tsc --noEmit
npm run lint
```