import { API_URL } from "./axios";

/**
 * Bentuk URL lengkap untuk gambar/file dari storage backend.
 * - Kosong -> string kosong
 * - Sudah http(s) -> dipakai apa adanya
 * - Path relatif -> digabung dengan API_URL
 */
export const getStorageUrl = (path?: string | null): string => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${clean}`;
};