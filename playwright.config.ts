import { defineConfig } from '@playwright/test';

const PORT = 3108;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Plays sound to a stand-in for the speakers, which keeps time even when the computer's own are asleep, as tab needs.
    launchOptions: { args: ['--disable-audio-output'] },
  },
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      E2E: '1',
      BETTER_AUTH_URL: `http://localhost:${PORT}`,
      RESEND_API_KEY: '',
      DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://localhost/guitar_master',
    },
  },
});
