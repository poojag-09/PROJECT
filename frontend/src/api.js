import axios from "axios";
export const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

export function apiClient(token) {
  const client = axios.create({ baseURL: API_BASE });
  if (token) client.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  return client;
}
