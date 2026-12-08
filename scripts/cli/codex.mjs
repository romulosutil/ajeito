import { PORT } from './config.mjs';
import { parseFlagValue } from './args.mjs';

export async function handleCodex(args) {
  const appUrl = parseFlagValue(args, '--app-url');
  if (!appUrl) {
    console.error('Uso: ajeito codex --app-url <URL local confirmada por ajeito app>');
    process.exitCode = 1;
    return;
  }
  try {
    const response = await fetch(`http://127.0.0.1:${PORT}/codex`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appUrl, cwd: process.cwd() }),
      signal: AbortSignal.timeout(6000),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(response.status === 404
        ? 'Reinicie o servidor do Ajeito com os scripts atualizados.' : result.error || 'Ativação recusada.');
    }
    console.log(`AJEITO_CODEX_READY ${result.origin}`);
  } catch (error) {
    console.error(`AJEITO_CODEX_ERROR ${error.message}`);
    process.exitCode = 1;
  }
}
