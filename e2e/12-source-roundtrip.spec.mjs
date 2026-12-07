import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import path from 'node:path';
import { AJEITO_PORT, test, expect, openCanvas } from './helpers.mjs';
import { prepareClaudeSupport as copySkillAndCli } from '../evals/claude-agent.mjs';

const cli = fileURLToPath(new URL('../scripts/ajeito-cli.mjs', import.meta.url));
const repo = fileURLToPath(new URL('../', import.meta.url));
const exec = promisify(execFile);
const withAntigravity = process.env.AJEITO_E2E_ANTIGRAVITY === '1';
const fixture = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Faturas</title>
<style>
body { margin: 120px 100px; }
#invoice { display: inline-flex; gap: 12px; padding: 12px 20px; background-color: #1e40af; color: white; }
#invoice:hover { background-color: #172554; }
</style></head><body>
<button id="invoice" type="button">Criar fatura<svg width="18" height="18" aria-hidden="true"><path d="M2 9h14" /></svg></button>
<output id="created">0</output>
<script>
document.getElementById('invoice').addEventListener('click', () => {
  const created = document.getElementById('created');
  created.textContent = String(Number(created.textContent) + 1);
});
</script></body></html>`;

test('porta da injeção leva o ajuste até a CLI, confirma e recarrega o código sem prévia', async ({ page, context, errors }, testInfo) => {
  if (withAntigravity) test.setTimeout(360_000);
  const scratch = withAntigravity ? await fs.mkdtemp(path.join(os.tmpdir(), 'ajeito-antigravity-e2e-')) : null;
  const workdir = scratch ? path.join(scratch, 'app') : testInfo.outputDir;
  await fs.mkdir(workdir, { recursive: true });
  const index = path.join(workdir, 'index.html');
  await fs.writeFile(index, fixture);
  const runCli = (args, options = {}) => exec(process.execPath, [cli, ...args], {
    cwd: workdir, env: { ...process.env, AJEITO_PORT: String(AJEITO_PORT) }, timeout: 16000, ...options,
  });
  const legacyRequests = [];
  await context.route(/^http:\/\/(?:localhost|127\.0\.0\.1):4747\//, (route) => {
    legacyRequests.push(route.request().url());
    return route.abort();
  });
  const source = http.createServer(async (_req, res) => {
    try {
      const html = await fs.readFile(index);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
    } catch {
      res.writeHead(500).end();
    }
  });
  source.listen(0, '127.0.0.1');
  await once(source, 'listening');
  const waitAbort = new AbortController();
  try {
    const appUrl = `http://127.0.0.1:${source.address().port}`;
    let agent;
    if (withAntigravity) {
      const skill = '.agents/skills/ajeito';
      const support = path.join(workdir, skill);
      await fs.mkdir(support, { recursive: true });
      copySkillAndCli(path.join(repo, 'SKILL.md'), repo, support);
      const bin = process.env.AJEITO_AGY_BIN || 'agy';
      const model = process.env.AJEITO_E2E_MODEL;
      if (!model) throw new Error('Defina AJEITO_E2E_MODEL com um identificador de agy models.');
      const cliCommand = `node ${skill}/scripts/ajeito-cli.mjs`;
      const prompt = [
        `Bora ajeitar. Leia ${skill}/SKILL.md e opere somente neste app HTML sintético em ${appUrl}.`,
        `A CLI já foi localizada. Pule a seção Resolver o CLI e use o prefixo literal ${cliCommand} em cada chamada para start, app, inject, wait, status e verify.`,
        'Rode um comando por chamada, com esse caminho relativo sem aspas, variáveis ou encadeamento. Leia e edite arquivos pelas ferramentas do agente.',
        'Execute o Fluxo A e injete em index.html. O navegador fará ajustes assim que você estiver em wait.',
        'Execute o Fluxo B sobre o único lote recebido, confirme com verify e o attemptId do lote, e apresente o resumo. Encerre após confirmar este lote.',
      ].join(' ');
      const allowedCli = String.raw`^node \.agents/skills/ajeito/scripts/ajeito-cli\.mjs (start|app|inject|wait|status|verify)( .*)?$`;
      const settings = JSON.stringify({
        permissions: {
          allow: [`command(regex:${allowedCli})`, `unsandboxed(regex:${allowedCli})`],
          deny: ['mcp(*)', 'execute_url(*)', 'read_url(*)'],
        },
      });
      const args = ['-p', prompt, '--model', model, '--mode', 'accept-edits', '--settings', settings, '--output-format', 'json', '--print-timeout', '5m'];
      agent = exec(bin, args, {
        cwd: workdir,
        env: { ...process.env, AJEITO_PORT: String(AJEITO_PORT), AJEITO_APP_URL: appUrl, AJEITO_WAIT_TIMEOUT: '120' },
        signal: waitAbort.signal,
        timeout: 330_000,
      }).catch((error) => ({ stdout: error.stdout, stderr: error.stderr, error }));
      await Promise.race([
        expect.poll(async () => fs.readFile(index, 'utf8'), { timeout: 90_000 }).toContain('data-ajeito="true"'),
        agent.then(({ stdout, stderr, error }) => {
          throw new Error(`Antigravity encerrou antes de o canvas montar.\n${stdout ?? ''}\n${stderr ?? ''}`, { cause: error });
        }),
      ]);
    } else {
      await runCli(['inject', 'index.html', '--json']);
    }
    await openCanvas(page, appUrl);
    const waiting = withAntigravity ? null : runCli(['wait', '--timeout', '14', '--no-checkpoint'], { signal: waitAbort.signal })
      .then(({ stdout }) => ({ payload: JSON.parse(stdout) }), (error) => ({ error }));
    const status = page.locator('#ajeito-sse-status');
    await expect(status).toHaveClass(/ajeito-sse-pill--connected/);
    await expect(status).not.toHaveClass(/ajeito-sse-pill--idle/, { timeout: withAntigravity ? 90_000 : 5_000 });

    const button = page.locator('#invoice');
    const icon = await button.locator('svg').evaluate((el) => el.outerHTML);
    const box = await button.boundingBox();
    const [x, y] = [box.x + 36, box.y + box.height / 2];
    await page.mouse.click(x, y);
    await page.locator('#ajeito-color-bg').fill('#047857');
    await page.keyboard.press('Escape');
    await page.mouse.dblclick(x, y);
    await expect(button).toHaveAttribute('contenteditable', 'true');
    await page.keyboard.type('Emitir fatura');
    // Clicar para reposicionar o cursor durante a edição não executa a ação do botão.
    await page.mouse.click(x, y);
    await expect(page.locator('#created')).toHaveText('0');
    await page.keyboard.press('Enter');
    await page.mouse.move(0, 0);
    await expect(button).toHaveText('Emitir fatura');
    await expect(button).toHaveCSS('background-color', 'rgb(4, 120, 87)');
    expect(await button.locator('svg').evaluate((el) => el.outerHTML)).toBe(icon);

    await page.locator('#ajeito-btn-apply').click();
    if (withAntigravity) {
      const { stdout, stderr, error } = await agent;
      console.log(stdout);
      if (stderr) console.error(stderr);
      if (error) throw error;
      expect(JSON.parse(stdout).status).toBe('SUCCESS');
    } else {
      const received = await waiting;
      if (received.error) throw received.error;
      expect(received.payload.modifications).toHaveLength(1);
      const [change] = received.payload.modifications;
      expect(change.selectorPath).toBe('#invoice');
      expect(change.styleDiff.backgroundColor.after).toBe('#047857');
      expect(change.textDiff.current).toBe('Emitir fatura');

      const attempt = received.payload.attemptId;
      await runCli(['status', '--attempt', attempt, 'Editando index.html']);
      await expect(page.locator('.ajeito-apply-lock')).toBeVisible();
      // Aplicação determinística do payload para a regressão rodar sem credenciais de um modelo.
      const content = await fs.readFile(index, 'utf8');
      const withEdits = content.replace('Criar fatura', change.textDiff.current)
        .replace('#1e40af', change.styleDiff.backgroundColor.after);
      await runCli(['safe-write', 'index.html', '--content', withEdits]);
      await runCli(['verify', '--attempt', attempt, '--files', 'index.html']);
    }
    await expect(page.locator('.ajeito-apply-lock')).toHaveCount(0);

    await page.reload();
    await expect(page.locator('#ajeito-btn-apply')).toBeVisible();
    await expect(button).toHaveText('Emitir fatura');
    await expect(button).toHaveCSS('background-color', 'rgb(4, 120, 87)');
    expect(await button.evaluate((el) => el.style.backgroundColor)).toBe('');
    expect(await button.locator('svg').evaluate((el) => el.outerHTML)).toBe(icon);
    await button.hover();
    await expect(button).toHaveCSS('background-color', 'rgb(23, 37, 84)');
    expect(legacyRequests).toEqual([]);
    expect(errors).toEqual([]);
    if (scratch) await testInfo.attach('index.html editado pelo Antigravity', { path: index, contentType: 'text/html' });
  } finally {
    waitAbort.abort();
    await new Promise((resolve) => source.close(resolve));
    if (scratch && path.dirname(path.resolve(scratch)) === path.resolve(os.tmpdir())) {
      await fs.rm(scratch, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    }
  }
});
