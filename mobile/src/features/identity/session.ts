import axios, { isAxiosError, InternalAxiosRequestConfig } from "axios";
import * as storage from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { api } from "../../services/api";
import { apiUrl } from "../../config/env";

export type User = {
  userId: string;
  username: string;
  email: string;
  avatarId: string;
};
type Pair = { accessToken: string; refreshToken: string; user: User };
type State = {
  user?: User;
  phase: "starting" | "ready" | "offline";
  notice?: string;
};
const key = "midnight.refresh";
export const auth = axios.create({ baseURL: apiUrl, timeout: 8000 });
let state: State = { phase: "starting" };
let access: string | undefined;
let generation = 0;
let flight: Promise<void> | undefined;
const listeners = new Set<() => void>();
function publish(next: State) {
  state = next;
  listeners.forEach((f) => f());
}
export function snapshot() {
  return state;
}
export function useSession() {
  return useSyncExternalStore(subscribe, snapshot);
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
async function save(data: Pair, version: number) {
  if (version !== generation) return;
  await storage.setItemAsync(key, data.refreshToken);
  if (version !== generation) return;
  access = data.accessToken;
  publish({ user: data.user, phase: "ready" });
}
export async function authenticate(
  mode: "login" | "register",
  input: { email: string; password: string; username?: string },
) {
  const version = ++generation;
  const { data } = await auth.post<Pair>("/api/v1/auth/" + mode, input);
  await save(data, version);
}
async function clear(notice?: string) {
  generation++;
  access = undefined;
  try {
    await storage.deleteItemAsync(key);
  } finally {
    publish({ phase: "ready", notice });
  }
}
async function rotate() {
  const version = generation;
  const token = await storage.getItemAsync(key);
  if (!token) {
    await clear();
    return;
  }
  try {
    const { data } = await auth.post<Pair>("/api/v1/auth/refresh", {
      refreshToken: token,
    });
    await save(data, version);
  } catch (error) {
    if (
      version === generation &&
      isAxiosError(error) &&
      [400, 401, 403].includes(error.response?.status ?? 0)
    ) {
      await clear("Oturumunuz sona erdi. Yeniden giriş yapın.");
    }
    throw error;
  }
}
function renew() {
  return (flight ??= rotate().finally(() => {
    flight = undefined;
  }));
}
export async function restore() {
  try {
    await renew();
  } catch {
    if (!access && state.phase !== "ready") publish({ phase: "offline" });
  }
}
export async function logout() {
  await flight?.catch(() => {});
  let notice;
  try {
    const token = await storage.getItemAsync(key);
    if (token) await auth.post("/api/v1/auth/logout", { refreshToken: token });
  } catch {
    notice = "Cihazdan çıkış yapıldı. Sunucu oturumu kapatılamadı.";
  } finally {
    await clear(notice);
  }
}
type Request = InternalAxiosRequestConfig & {
  retried?: boolean;
  session?: number;
};
api.interceptors.request.use((config: Request) => {
  if (access && config.url?.startsWith("/api/v1/")) {
    config.session = generation;
    config.headers.set("Authorization", "Bearer " + access);
  }
  return config;
});
api.interceptors.response.use(undefined, async (error) => {
  const config: Request = error.config;
  if (
    error.response?.status !== 401 ||
    !access ||
    config?.session !== generation ||
    config.retried
  )
    throw error;
  config.retried = true;
  if (config.headers.get("Authorization") === "Bearer " + access) await renew();
  if (!access || config.session !== generation) throw error;
  return api.request(config);
});
export async function profile(patch?: Pick<User, "username" | "avatarId">) {
  const version = generation;
  const path = "/api/v1/me";
  const { data } = patch
    ? await api.patch<User>(path, patch)
    : await api.get<User>(path);
  if (version === generation && access) publish({ phase: "ready", user: data });
}
