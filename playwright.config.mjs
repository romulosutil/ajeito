// Playwright — suíte E2E do Ajeito (canvas REAL em Chrome real).
// Portas próprias (não colidem com 4747/3000 do uso diário): servidor Ajeito 4799, página 4798.
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const AJEITO_PORT = Number(process.env.AJEITO_E2E_SERVER_PORT || 4799);
export const PAGE_PORT = Number(process.env.AJEITO_E2E_PAGE_PORT || 4798);

// O servidor grava `.ajeito-last-payload.json` em process.cwd(): roda num diretório temporário
// para nunca tocar nos arquivos de estado do usuário.
const SERVER_CWD = path.join(os.tmpdir(), `ajeito-e2e-server-${AJEITO_PORT}`);
fs.mkdirSync(SERVER_CWD, { recursive: true });

// Navegador: Chrome instalado (channel 'chrome'). Sem Chrome, defina PLAYWRIGHT_CHROMIUM_EXECUTABLE
// com o caminho de um Chrome/Chromium; sem nenhum dos dois, o Chromium do Playwright é usado
// (exige `npx playwright install chromium`).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;
const launchOptions = { args: ['--no-sandbox'] };
if (executablePath) launchOptions.executablePath = executablePath;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.mjs',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  outputDir: AJEITO_PORT === 4799 && PAGE_PORT === 4798
    ? 'test-results'
    : `.ajeito-e2e-results-${AJEITO_PORT}-${PAGE_PORT}`,
  use: {
    baseURL: `http://127.0.0.1:${PAGE_PORT}`,
    viewport: { width: 1280, height: 900 },
    ...(executablePath ? {} : { channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' }),
    launchOptions,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: `node "${path.join(ROOT, 'scripts', 'ajeito-server.mjs')}"`,
      cwd: SERVER_CWD,
      url: `http://127.0.0.1:${AJEITO_PORT}/health`,
      env: { AJEITO_PORT: String(AJEITO_PORT), AJEITO_FOREGROUND: '1' },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `node "${path.join(ROOT, 'e2e', 'static-server.mjs')}"`,
      cwd: ROOT,
      url: `http://127.0.0.1:${PAGE_PORT}/`,
      env: { E2E_PAGE_PORT: String(PAGE_PORT), AJEITO_PORT: String(AJEITO_PORT) },
      reuseExistingServer: false,
      timeout: 15_000,
    },
  ],
});
