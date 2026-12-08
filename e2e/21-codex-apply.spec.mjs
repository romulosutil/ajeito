import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { centerOf, expect, openCanvas, test } from './helpers.mjs';

const cli = fileURLToPath(new URL('../scripts/ajeito-cli.mjs', import.meta.url));
const server = fileURLToPath(new URL('../scripts/ajeito-server.mjs', import.meta.url));
const exec = promisify(execFile);
const realCodex = process.env.AJEITO_E2E_REAL_CODEX === '1';
const fixture = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Teste do Codex</title></head>
<body style="padding:100px"><h1 id="target">Título original</h1></body></html>`;

const mockCodex = String.raw`
  import fs from 'node:fs';
  if (process.argv.includes('--version')) { console.log('codex-cli test'); process.exit(0); }
  const output = process.argv[process.argv.indexOf('--output-last-message') + 1];
  const snapshot = JSON.parse(process.argv.at(-1).match(/dados do envio em ("(?:\\.|[^"\\])*")/)[1]);
  const payload = JSON.parse(fs.readFileSync(snapshot, 'utf8'));
  const edit = payload.modifications[0].textDiff;
  fs.appendFileSync('execucoes.txt', payload.attemptId + '\n');
  console.log(JSON.stringify({ type: 'turn.started' }));
  if (edit.current === 'Falhar no teste') process.exit(2);
  if (edit.current === 'Primeiro na fila') {
    for (let i = 0; i < 100 && !fs.existsSync('liberar.txt'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (!fs.existsSync('liberar.txt')) process.exit(3);
  }
  const html = fs.readFileSync('index.html', 'utf8');
  fs.writeFileSync('index.html', html.replace(edit.original, edit.current));
  fs.writeFileSync(output, JSON.stringify({ status: 'applied', message: 'Alteração aplicada.', files: ['index.html'] }));
`;

const close = (instance) => new Promise((resolve) => instance.close(resolve));

async function listen(instance) {
  instance.listen(0, '127.0.0.1');
  await once(instance, 'listening');
  return instance.address().port;
}

async function editTitle(page, text) {
  const { x, y } = await centerOf(page, '#target');
  await page.mouse.dblclick(x, y);
  await expect(page.locator('#target')).toHaveAttribute('contenteditable', 'true');
  await page.keyboard.type(text);
  await page.keyboard.press('Enter');
  await expect(page.locator('#target')).toHaveText(text);
  await page.locator('#ajeito-btn-apply').click();
}

test('Codex automático aplica o clique no arquivo com zero ouvintes e mantém falhas recuperáveis', async ({ page, request, errors }) => {
  if (realCodex) test.setTimeout(240_000);
  const tmp = path.resolve(os.tmpdir());
  const cwd = await fs.mkdtemp(path.join(tmp, 'ajeito-codex-e2e-'));
  const index = path.join(cwd, 'index.html');
  const fake = path.join(cwd, 'codex-fixture.mjs');
  const source = http.createServer(async (_req, res) => {
    try {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(await fs.readFile(index));
    } catch { res.writeHead(500).end(); }
  });
  let daemon;
  try {
    await fs.writeFile(index, fixture);
    if (!realCodex) await fs.writeFile(fake, mockCodex);
    const appUrl = `http://127.0.0.1:${await listen(source)}`;
    const portReservation = http.createServer();
    const port = await listen(portReservation);
    await close(portReservation);
    const endpoint = `http://127.0.0.1:${port}`;
    const env = { ...process.env, AJEITO_PORT: String(port), AJEITO_HOST: '127.0.0.1', AJEITO_WATCH: '' };
    if (!realCodex) env.AJEITO_CODEX_BIN = fake;
    daemon = spawn(process.execPath, [server], { cwd, env, stdio: 'ignore', windowsHide: true });
    await expect.poll(async () => fetch(`${endpoint}/health`).then((r) => r.ok, () => false)).toBe(true);
    const runCli = (args) => exec(process.execPath, [cli, ...args], { cwd, env, timeout: 18_000 });
    await runCli(['inject', 'index.html']);
    expect((await runCli(['codex', '--app-url', appUrl])).stdout).toContain('AJEITO_CODEX_READY');
    const health = await (await request.get(`${endpoint}/health`)).json();
    expect(health).toMatchObject({ codexAutomatic: true, waitingListeners: 0 });

    await openCanvas(page, appUrl);
    const status = page.locator('.ajeito-send-status [role="status"]');
    await expect(page.locator('#ajeito-sse-status')).toHaveClass(/ajeito-sse-pill--connected/);
    await expect(status).not.toContainText('Agente fora de escuta');
    await editTitle(page, 'Título aplicado pelo Codex');
    try {
      await expect(status).toContainText(/Concluído|Falhou/, { timeout: realCodex ? 170_000 : 10_000 });
      await expect(status).toContainText('Concluído', { timeout: 500 });
    } catch (error) {
      const { attemptId } = JSON.parse(await fs.readFile(path.join(cwd, '.ajeito-last-payload.json'), 'utf8'));
      const result = await (await request.get(`${endpoint}/apply-status?attemptId=${attemptId}`)).json();
      throw new Error(`O Codex não confirmou a aplicação: ${JSON.stringify(result.status)}`, { cause: error });
    }
    const applied = await fs.readFile(index, 'utf8');
    expect(applied).toContain('id="target">Título aplicado pelo Codex</h1>');
    await page.reload();
    await expect(page.locator('#target')).toHaveText('Título aplicado pelo Codex');
    await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
    expect(errors).toEqual([]);

    if (realCodex) return;

    const payload = JSON.parse(await fs.readFile(path.join(cwd, '.ajeito-last-payload.json'), 'utf8'));
    const forbidden = await request.post(`${endpoint}/apply`, { headers: { Origin: endpoint }, data: payload });
    expect(forbidden.status()).toBe(403);
    const duplicate = await request.post(`${endpoint}/apply`, { headers: { Origin: appUrl }, data: payload });
    expect((await duplicate.json()).status.phase).toBe('done');
    expect((await fs.readFile(path.join(cwd, 'execucoes.txt'), 'utf8')).trim()).toBe(payload.attemptId);

    await editTitle(page, 'Falhar no teste');
    await expect(status).toContainText('Falhou');
    await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);
    await page.getByRole('button', { name: 'Envios' }).click();
    await expect(page.getByRole('button', { name: 'Recuperar alterações' })).toBeVisible();
    expect(await fs.readFile(index, 'utf8')).toBe(applied);

    const submit = async (original, current) => {
      const attemptId = randomUUID();
      const modifications = [{ ...payload.modifications[0], textDiff: { changed: true, original, current } }];
      const response = await request.post(`${endpoint}/apply`, {
        headers: { Origin: appUrl }, data: { ...payload, attemptId, modifications },
      });
      expect(response.ok()).toBeTruthy();
      return (await response.json()).status;
    };
    const first = await submit('Título aplicado pelo Codex', 'Primeiro na fila');
    const second = await submit('Primeiro na fila', 'Segundo na fila');
    expect(first.phase).toBe('working');
    expect(second.phase).toBe('queued');
    expect((await (await request.get(`${endpoint}/wait?timeout=1`)).json()).status).toBe('timeout');
    await fs.writeFile(path.join(cwd, 'liberar.txt'), 'liberado');
    await expect.poll(async () => {
      const response = await request.get(`${endpoint}/apply-status?attemptId=${second.attemptId}`);
      return (await response.json()).status.phase;
    }).toBe('done');
    expect(await fs.readFile(index, 'utf8')).toContain('id="target">Segundo na fila</h1>');
  } finally {
    if (daemon && daemon.exitCode === null) {
      const exited = once(daemon, 'exit');
      daemon.kill();
      await exited;
    }
    await close(source);
    if (path.dirname(cwd) === tmp) await fs.rm(cwd, { recursive: true, force: true, maxRetries: 4, retryDelay: 125 });
  }
});
