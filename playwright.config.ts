import { defineConfig, devices } from "@playwright/test";

const porta = 3100;

// Configuração fictícia: os testes nunca falam com o Supabase real.
// As variáveis do processo valem mais que as do .env.local.
const env = {
  NEXT_PUBLIC_SUPABASE_URL: "https://supabase.invalid",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_teste",
  CONTATO_PRIVACIDADE: "privacidade@exemplo.invalid",
};

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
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
