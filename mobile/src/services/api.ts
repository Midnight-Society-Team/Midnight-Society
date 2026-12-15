import axios, { isAxiosError } from "axios";
import { apiUrl } from "../config/env";

export const api = axios.create({ baseURL: apiUrl, timeout: 5000 });

export async function checkHealth(): Promise<string> {
  if (!apiUrl) return "EXPO_PUBLIC_API_URL eksik";
  try {
    const { data } = await api.get<{ status: string }>("/actuator/health");
    return data?.status === "UP" ? "Bağlı" : "Sunucu hazır değil";
  } catch (error) {
    return isAxiosError(error) && error.response
      ? "Sunucu hatası (HTTP " + error.response.status + ")"
      : "Bağlanılamadı. Ağı ve sunucu adresini kontrol edin.";
  }
}
