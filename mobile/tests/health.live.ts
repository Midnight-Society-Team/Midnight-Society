import { checkHealth } from "../src/services/api";

test("Compose backend responds UP through the mobile Axios client", async () => {
  expect(await checkHealth()).toBe("Bağlı");
}, 8000);
