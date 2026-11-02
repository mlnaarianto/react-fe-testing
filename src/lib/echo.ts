import Echo from "laravel-echo";
import Pusher from "pusher-js";
import api from "./axios";

// laravel-echo butuh Pusher terdaftar secara global
declare global {
  interface Window {
    Pusher: typeof Pusher;
  }
}
window.Pusher = Pusher;

const echo = new Echo({
  broadcaster: "reverb",
  key: import.meta.env.VITE_REVERB_APP_KEY,
  wsHost: import.meta.env.VITE_REVERB_HOST,
  wsPort: Number(import.meta.env.VITE_REVERB_PORT) || 80,
  wssPort: Number(import.meta.env.VITE_REVERB_PORT) || 443,
  forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? "http") === "https",
  enabledTransports: ["ws", "wss"],

  // Pakai instance axios yang sama dengan seluruh app (lib/axios.ts).
  // Header Authorization: Bearer dibaca dari tokenStorage di setiap
  // request oleh request interceptor (termasuk refresh proaktif dan
  // retry saat 401), jadi token yang dipakai untuk /broadcasting/auth
  // selalu yang terbaru, termasuk saat Pusher reconnect otomatis.
  //
  // Parameter di-type "any" dengan sengaja: tipe "authorizer" di
  // pusher-js/laravel-echo berbeda-beda antar versi.
  authorizer: (channel: any) => {
    return {
      authorize: (socketId: any, callback: any) => {
        api
          .post("/broadcasting/auth", {
            socket_id: socketId,
            channel_name: channel.name,
          })
          .then((response) => callback(false, response.data))
          .catch((error) => callback(true, error));
      },
    };
  },
} as any);

/**
 * Putuskan koneksi WebSocket (logout / sesi berakhir).
 * Padanan NotificationSocketService().disconnect() di Flutter.
 */
export function disconnectEcho(): void {
  try {
    echo.disconnect();
  } catch (e) {
    console.error("Echo disconnect gagal:", e);
  }
}

export default echo;