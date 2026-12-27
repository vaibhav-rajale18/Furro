// Set VITE_API_URL in client/.env or on the build host for a separate API origin.
import axios from "axios";
const endpoint = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? "http://localhost:4000/api" : "/api")
).replace(/\/+$/, "");
const baseURL = endpoint.endsWith("/api") ? endpoint : endpoint + "/api";
export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30000,
});
export function photoUrl(path) {
  return path?.startsWith("/uploads/") ? baseURL.slice(0, -4) + path : path;
}
let token, account, refreshing;
let session = 0;
export function setToken(value, owner) {
  session++;
  account = owner;
  token = value;
  refreshing = null;
}
api.interceptors.request.use((config) => {
  config.session = session;
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
const publicAuth = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/logout",
  "/auth/refresh",
]);
async function refresh(current) {
  try {
    const { data } = await api.post("/auth/refresh");
    if (session !== current) throw Error("Session changed");
    if (data.user._id !== account) {
      window.dispatchEvent(new Event("expired"));
      throw Error("Account changed. Sign in again.");
    }
    token = data.accessToken;
  } catch (error) {
    if (session === current && error.response?.status === 401)
      window.dispatchEvent(new Event("expired"));
    throw error;
  } finally {
    if (session === current) refreshing = null;
  }
}
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    if (
      !config ||
      error.response?.status !== 401 ||
      config.retry ||
      publicAuth.has(config.url) ||
      config.session !== session ||
      !token
    )
      throw error;
    config.retry = true;
    if (config.headers.Authorization === "Bearer " + token) {
      refreshing ??= refresh(session);
      await refreshing;
    }
    if (config.session !== session) throw error;
    return api(config);
  },
);
