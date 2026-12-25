import { defineConfig, devices } from "@playwright/test";

const porta = 3101;

// Chamado por tests/login/executar.mjs, que sobe o banco isolado.
const env = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.E2E_SUPABASE_URL ?? "",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.E2E_SUPABASE_CHAVE ?? "",
  SITE_URL: `http://localhost:${porta}`,
};

if (!/^https:\/\/127\.0\.0\.1:\d+$/.test(env.NEXT_PUBLIC_SUPABASE_URL)) {
  throw new Error(
    "Estes testes só usam o banco isolado. Execute: npm run test:e2e:login"
  );
}

export default defineConfig({
  testDir: "./tests/login",
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${porta}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${porta}`,
    url: `http://localhost:${porta}`,
    env,
    // Um servidor já aberto poderia estar ligado ao banco real.
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
