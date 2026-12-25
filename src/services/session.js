const KEYS = ["token", "userId", "userName", "role", "session"];
export const SESSION_EVENT = "ozgun-session";

function notify() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function saveSession(data) {
  if (data.token) sessionStorage.setItem("token", data.token);
  localStorage.removeItem("token");
  localStorage.setItem("userId", String(data.userId ?? data.id ?? ""));
  localStorage.setItem("userName", data.name || "Kullanıcı");
  localStorage.setItem("role", data.role || "User");
  localStorage.setItem("session", "1");
  notify();
}

export function clearSession() {
  KEYS.forEach((key) => localStorage.removeItem(key));
  sessionStorage.removeItem("token");
  notify();
}

export function getToken() {
  return sessionStorage.getItem("token");
}

export function getUserId() {
  return localStorage.getItem("userId");
}

export function getUserName() {
  return localStorage.getItem("userName");
}

export function getRole() {
  return localStorage.getItem("role");
}

export function isLoggedIn() {
  return Boolean(getUserId() && localStorage.getItem("session") === "1");
}
