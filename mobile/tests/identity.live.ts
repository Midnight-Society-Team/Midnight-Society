import { randomUUID } from "node:crypto";
import {
  authenticate,
  auth,
  logout,
  profile,
  restore,
  snapshot,
} from "../src/features/identity/session";
import { api } from "../src/services/api";

let mockRefresh: string | null = null;
jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => mockRefresh,
  setItemAsync: async (_: string, value: string) => {
    mockRefresh = value;
  },
  deleteItemAsync: async () => {
    mockRefresh = null;
  },
}));

test("local HTTP identity lifecycle", async () => {
  const username = "test_" + randomUUID().slice(0, 8);
  const input = {
    email: username + "@example.invalid",
    password: randomUUID(),
  };
  const rejected = async (token: string | null) => {
    try {
      await auth.post("/api/v1/auth/refresh", { refreshToken: token });
      return false;
    } catch (e) {
      return (e as { response?: { status: number } }).response?.status === 401;
    }
  };
  try {
    await authenticate("register", { ...input, username });
    await logout();
    await authenticate("login", input);
    const old = mockRefresh;
    await restore();
    expect(await rejected(old)).toBe(true);
    await profile({ username: username + "_2", avatarId: "wolf" });
    await profile();
    expect(snapshot().user?.username).toBe(username + "_2");
    const current = mockRefresh;
    await logout();
    expect(await rejected(current)).toBe(true);
    expect(
      (await api.get("/api/v1/me", { validateStatus: () => true })).status,
    ).toBe(401);
  } catch (error) {
    const response = (error as { response?: { status: number } }).response;
    throw new Error(
      "Identity HTTP check failed: " +
        (response?.status ?? "connection or assertion"),
    );
  }
}, 30000);
