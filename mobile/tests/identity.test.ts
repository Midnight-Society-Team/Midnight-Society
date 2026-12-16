import * as store from "expo-secure-store";
import { api } from "../src/services/api";
import {
  auth,
  authenticate,
  logout,
  profile,
  restore,
  snapshot,
} from "../src/features/identity/session";
import { validate } from "../src/features/identity/forms";
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock("../src/config/env", () => ({ apiUrl: "http://localhost:8095" }));
const user = {
  userId: "1",
  username: "test",
  email: "a@test.org",
  avatarId: "moon",
};
const input = { email: user.email, password: "password" };
const pair = { accessToken: "access", refreshToken: "refresh", user };
const post = jest.spyOn(auth, "post");
const denied = { isAxiosError: true, response: { status: 401 } };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(store.getItemAsync).mockResolvedValue("refresh");
});
afterEach(async () => {
  jest.mocked(store.getItemAsync).mockResolvedValue(null);
  await logout();
});
test("login validation", () => {
  expect(validate("bad", input.password)).toBeTruthy();
  expect(validate(input.email, "short")).toBeTruthy();
  expect(validate(input.email, input.password)).toBeUndefined();
});
test("register validation", () => {
  expect(
    validate(input.email, input.password, "a", input.password),
  ).toBeTruthy();
  expect(validate(input.email, input.password, "test", "wrong")).toBeTruthy();
  expect(
    validate(input.email, input.password, "test", input.password),
  ).toBeUndefined();
});
test.each(["login", "register"] as const)(
  "%s saves only the refresh token",
  async (mode) => {
    post.mockResolvedValueOnce({ data: pair });
    await authenticate(mode, { ...input, username: user.username });
    expect(store.setItemAsync).toHaveBeenCalledTimes(1);
    expect(store.setItemAsync).toHaveBeenCalledWith(
      "midnight.refresh",
      "refresh",
    );
    expect(snapshot().user).toEqual(user);
  },
);
test("invalid login", async () => {
  post.mockRejectedValueOnce(denied);
  await expect(authenticate("login", input)).rejects.toEqual(denied);
  expect(store.setItemAsync).not.toHaveBeenCalled();
});
test("restore and logout", async () => {
  post.mockResolvedValueOnce({ data: pair }).mockResolvedValueOnce({});
  await restore();
  expect(snapshot().user).toEqual(user);
  await logout();
  expect(post).toHaveBeenLastCalledWith("/api/v1/auth/logout", {
    refreshToken: "refresh",
  });
  expect(store.deleteItemAsync).toHaveBeenCalled();
  expect(snapshot().user).toBeUndefined();
});
test("offline preserves token, invalid session removes it", async () => {
  post
    .mockRejectedValueOnce(new Error("offline"))
    .mockRejectedValueOnce(denied);
  await restore();
  expect(store.deleteItemAsync).not.toHaveBeenCalled();
  await restore();
  expect(store.deleteItemAsync).toHaveBeenCalled();
  expect(snapshot().notice).toBeTruthy();
});
test("parallel profile requests rotate once and retry with new access", async () => {
  post
    .mockResolvedValueOnce({ data: pair })
    .mockResolvedValueOnce({
      data: { ...pair, accessToken: "next", refreshToken: "new" },
    });
  await restore();
  api.defaults.adapter = async (config) => {
    if (config.headers.Authorization === "Bearer access")
      throw { ...denied, config };
    expect(config.headers.Authorization).toBe("Bearer next");
    return {
      data: { ...user, ...(config.data ? JSON.parse(config.data) : {}) },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  await Promise.all([profile(), profile()]);
  expect(post).toHaveBeenCalledTimes(2);
  expect(store.setItemAsync).toHaveBeenLastCalledWith(
    "midnight.refresh",
    "new",
  );
  await profile({ username: "updated", avatarId: "wolf" });
  expect(snapshot().user?.username).toBe("updated");
});
test("retry stops at second 401", async () => {
  post
    .mockResolvedValueOnce({ data: pair })
    .mockResolvedValueOnce({ data: pair });
  await restore();
  api.defaults.adapter = async (config) => {
    throw { ...denied, config };
  };
  await expect(profile()).rejects.toMatchObject(denied);
  expect(post).toHaveBeenCalledTimes(2);
});
