/**
 * Backend kökü (protokol + host + port, sonda / yok).
 * Yerelde varsayılan http://localhost:5103.
 * Production build'de VITE_API_ORIGIN boşsa aynı origin kullanılır; reverse proxy /api ve /images yönlendirir.
 */
function resolveOrigin() {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (raw != null && String(raw).trim() !== "") {
    return String(raw).replace(/\/$/, "");
  }

  if (import.meta.env.PROD && typeof window !== "undefined") {
    return window.location.origin;
  }

  return "http://localhost:5103";
}

export const API_ORIGIN = resolveOrigin();

/** /api öneki ile controller kökü */
export const API_URL = `${API_ORIGIN}/api`;

export const API_AUTH_URL = `${API_ORIGIN}/api/auth`;

/** Göreli görsel yolu veya tam URL */
export function assetUrl(path) {
  if (path == null || path === "") return "";
  const p = String(path);
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  return `${API_ORIGIN}/${p.replace(/^\//, "")}`;
}
