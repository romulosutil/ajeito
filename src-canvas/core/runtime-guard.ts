/**
 * Ajeito — Guard de produção (`core/runtime-guard.ts`)
 * A tag `<script data-ajeito>` fica no arquivo do projeto enquanto a sessão dura. Se ela escapar para
 * um deploy (esqueceram o `ajeito clean`), o canvas NÃO pode montar no domínio público: nada de UI,
 * nada de SSE/fetch para o servidor local. Só monta em hosts de desenvolvimento ou quando a tag pede
 * explicitamente com `data-ajeito-allow-host` (ex.: túnel/host customizado de dev).
 * Módulo puro (sem DOM): testável com a tabela de hosts em tests/runtime-guard.test.mjs.
 */

/** Atributo da tag que libera a montagem em qualquer host (opt-in explícito). */
export const AJEITO_ALLOW_HOST_ATTR = 'data-ajeito-allow-host';

export interface RuntimeGuardInput {
  /** `location.hostname` (sem porta). IPv6 pode vir com ou sem colchetes. */
  hostname: string;
  /** `location.protocol` (ex.: "http:", "file:"). */
  protocol?: string;
  /** true se a tag `<script data-ajeito>` tem `data-ajeito-allow-host`. */
  allowHostAttr?: boolean;
}

export interface RuntimeGuardDecision {
  allowed: boolean;
  reason: 'dev-host' | 'private-network' | 'file-protocol' | 'allow-host-attr' | 'blocked-host';
}

/** Hosts de desenvolvimento por nome. */
const DEV_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

/** Faixas IPv4 privadas/loopback/link-local (RFC 1918, RFC 3927, 127/8). */
function isPrivateIPv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  if (a === 127) return true; // loopback
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 169 && b === 254) return true; // link-local
  return false;
}

/** IPv6 loopback, ULA (fc00::/7) e link-local (fe80::/10). */
function isPrivateIPv6(host: string): boolean {
  if (!host.includes(':')) return false;
  const h = host.toLowerCase();
  if (h === '::1' || /^0*:0*:0*:0*:0*:0*:0*:0*1$/.test(h)) return true;
  if (/^f[cd][0-9a-f]{2}:/.test(h)) return true;
  if (/^fe[89ab][0-9a-f]:/.test(h)) return true;
  return false;
}

/** Normaliza o hostname: minúsculo, sem colchetes de IPv6 e sem ponto final de FQDN. */
export function normalizeHostname(hostname: string): string {
  let h = String(hostname || '').trim().toLowerCase();
  if (h.startsWith('[') && h.endsWith(']')) h = h.slice(1, -1);
  if (h.endsWith('.')) h = h.slice(0, -1);
  return h;
}

/**
 * Decide se o canvas pode montar neste host.
 * Liberado: localhost, 127.0.0.0/8, [::1], 0.0.0.0, `*.localhost`, `*.local` (mDNS de LAN),
 * IPv4 privados (10/8, 172.16/12, 192.168/16, 169.254/16), IPv6 ULA/link-local, `file:` e host vazio
 * (página aberta do disco); ou qualquer host quando a tag tem `data-ajeito-allow-host`.
 */
export function evaluateRuntimeGuard(input: RuntimeGuardInput): RuntimeGuardDecision {
  if (input.allowHostAttr) return { allowed: true, reason: 'allow-host-attr' };
  if (input.protocol === 'file:') return { allowed: true, reason: 'file-protocol' };

  const host = normalizeHostname(input.hostname);
  if (host === '') return { allowed: true, reason: 'file-protocol' };
  if (DEV_HOSTNAMES.has(host)) return { allowed: true, reason: 'dev-host' };
  if (host.endsWith('.localhost')) return { allowed: true, reason: 'dev-host' };
  if (isPrivateIPv4(host) || isPrivateIPv6(host)) return { allowed: true, reason: 'private-network' };
  if (host.endsWith('.local')) return { allowed: true, reason: 'private-network' };
  return { allowed: false, reason: 'blocked-host' };
}

/** Mensagem única (pt-BR) do `console.warn` quando o guard bloqueia a montagem. */
export function buildRuntimeGuardWarning(hostname: string): string {
  return (
    `[Ajeito] Canvas NÃO montado em "${normalizeHostname(hostname)}": não é um host de desenvolvimento. ` +
    'A tag <script data-ajeito> ficou no código do projeto. Remova-a com `npx ajeito clean` (ou ' +
    '`node scripts/ajeito-cli.mjs clean`) antes do deploy. Para usar o Ajeito num host de dev ' +
    `customizado (túnel, domínio interno), adicione o atributo ${AJEITO_ALLOW_HOST_ATTR} na tag.`
  );
}

/** Lê a tag do Ajeito no documento (a que está executando, ou a primeira `script[data-ajeito]`). */
export function findAjeitoScriptTag(doc: Document | undefined, current?: Element | null): Element | null {
  if (current && typeof current.hasAttribute === 'function' && current.hasAttribute('data-ajeito')) return current;
  try {
    return doc?.querySelector?.('script[data-ajeito]') ?? null;
  } catch {
    return null;
  }
}

/** A CLI grava o endereço do servidor na tag. Cópias locais do bundle mantêm o padrão. */
export function resolveAjeitoServerUrl(scriptTag: Element | null): string {
  const src = scriptTag?.getAttribute?.('src');
  if (src) {
    try {
      const url = new URL(src);
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
    } catch {
      // Um caminho relativo não identifica o servidor Ajeito.
    }
  }
  return 'http://localhost:4747';
}

/**
 * Avalia o guard no ambiente real (window/document). Fora de navegador (testes, SSR) devolve
 * permitido, para não mudar o comportamento de quem instancia o app à mão.
 */
export function checkRuntimeEnvironment(
  win: { location?: { hostname?: string; protocol?: string } } | undefined,
  scriptTag: Element | null
): RuntimeGuardDecision & { hostname: string } {
  const loc = win?.location;
  if (!loc || typeof loc.hostname !== 'string') {
    return { allowed: true, reason: 'dev-host', hostname: '' };
  }
  const allowHostAttr = Boolean(scriptTag && typeof scriptTag.hasAttribute === 'function' && scriptTag.hasAttribute(AJEITO_ALLOW_HOST_ATTR));
  const decision = evaluateRuntimeGuard({ hostname: loc.hostname, protocol: loc.protocol, allowHostAttr });
  return { ...decision, hostname: loc.hostname };
}
