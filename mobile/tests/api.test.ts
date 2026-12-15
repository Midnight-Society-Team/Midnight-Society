import { api, checkHealth } from "../src/services/api";
jest.mock("../src/config/env", () => ({ apiUrl: "http://localhost:8080" }));
const get = jest.spyOn(api, "get");
test("health UP", async () => {
  get.mockResolvedValueOnce({ data: { status: "UP" } });
  expect(await checkHealth()).toBe("Bağlı");
  expect(get).toHaveBeenCalledWith("/actuator/health");
});
test("DOWN", async () => {
  get.mockResolvedValueOnce({ data: { status: "DOWN" } });
  expect(await checkHealth()).toContain("hazır değil");
});
test("offline", async () => {
  get.mockRejectedValueOnce(new Error("offline"));
  expect(await checkHealth()).toContain("Bağlanılamadı");
});
test("HTTP 503", async () => {
  get.mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } });
  expect(await checkHealth()).toContain("HTTP 503");
});
