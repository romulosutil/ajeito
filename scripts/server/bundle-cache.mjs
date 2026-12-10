/**
 * Ajeito Server — Cache em memória do bundle `/ajeito-canvas.js` com ETag (SHA-256) e gzip (nível 6).
 *
 * Mantém no máximo uma entrada ativa em memória (`raw` + `gzip` + `etag`), indexada por
 * `mtimeMs:size` do arquivo em disco, e agrupa leituras concorrentes (request coalescing)
 * para evitar bloqueios no event loop durante rajadas de requisições.
 */

import fsPromises from 'node:fs/promises';
import { createHash } from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const gzipAsync = promisify(zlib.gzip);
const GZIP_LEVEL = 6;

/**
 * Verifica se o cabeçalho `Accept-Encoding` aceita `gzip` (respeitando `q=0`).
 * @param {string | string[] | undefined} header
 * @returns {boolean}
 */
export function acceptsGzip(header) {
  if (!header) return false;
  const raw = Array.isArray(header) ? header.join(',') : String(header);
  for (const part of raw.split(',')) {
    const tokens = part.trim().split(';');
    const encoding = tokens[0].trim().toLowerCase();
    if (encoding !== 'gzip') continue;
    let q = 1;
    for (let i = 1; i < tokens.length; i++) {
      const param = tokens[i].trim().toLowerCase();
      if (param.startsWith('q=')) {
        const parsed = Number(param.slice(2));
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (q > 0) return true;
  }
  return false;
}

/**
 * Compara `If-None-Match` com o `ETag` atual segundo comparação fraca (RFC 9110 §13.1.2).
 * @param {string | string[] | undefined} ifNoneMatch
 * @param {string} etag
 * @returns {boolean}
 */
export function matchesEtag(ifNoneMatch, etag) {
  if (!ifNoneMatch || !etag) return false;
  const raw = (Array.isArray(ifNoneMatch) ? ifNoneMatch.join(',') : String(ifNoneMatch)).trim();
  if (!raw) return false;
  if (raw === '*') return true;

  const stripWeak = (tag) => (tag.startsWith('W/') ? tag.slice(2) : tag);
  const target = stripWeak(etag.trim());

  for (const candidate of raw.split(',')) {
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    if (trimmed === '*' || stripWeak(trimmed) === target) return true;
  }
  return false;
}

/**
 * Adiciona um token ao cabeçalho `Vary` sem sobrescrever valores já definidos (ex.: `Origin`).
 * @param {import('node:http').ServerResponse} res
 * @param {string} value
 */
export function appendVary(res, value) {
  const existing = res.getHeader('Vary');
  const items = [];
  const seen = new Set();

  const pushToken = (token) => {
    const trimmed = token.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push(trimmed);
  };

  if (Array.isArray(existing)) {
    for (const entry of existing) {
      for (const part of String(entry).split(',')) pushToken(part);
    }
  } else if (typeof existing === 'string' && existing.length > 0) {
    for (const part of existing.split(',')) pushToken(part);
  }

  pushToken(value);
  res.setHeader('Vary', items.join(', '));
}

/**
 * Cria um cache em memória de entrada única para o bundle em `bundlePath`.
 * @param {string} bundlePath
 * @param {{ readFile?: typeof fsPromises.readFile, stat?: typeof fsPromises.stat, compress?: (buf: Buffer) => Promise<Buffer> }} [deps]
 */
export function createBundleCache(bundlePath, deps = {}) {
  const statFn = deps.stat || fsPromises.stat;
  const readFileFn = deps.readFile || fsPromises.readFile;
  const compressFn = deps.compress || ((buf) => gzipAsync(buf, { level: GZIP_LEVEL }));

  /** @type {{ sig: string, raw: Buffer, gzip: Buffer, etag: string } | null} */
  let entry = null;
  /** @type {Promise<{ sig: string, raw: Buffer, gzip: Buffer, etag: string } | null> | null} */
  let inFlight = null;
  /** @type {string | null} */
  let inFlightSig = null;
  let generation = 0;

  async function get() {
    let st;
    try {
      st = await statFn(bundlePath);
    } catch {
      entry = null;
      return null;
    }

    if (st.size === 0) {
      entry = null;
      return null;
    }

    const sig = `${st.mtimeMs}:${st.size}`;
    if (entry && entry.sig === sig) {
      return entry;
    }
    if (inFlight && inFlightSig === sig) {
      return inFlight;
    }

    const expectedGen = generation;
    const loadPromise = (async () => {
      try {
        const raw = await readFileFn(bundlePath);
        if (!raw || raw.length === 0) {
          if (generation === expectedGen) entry = null;
          return null;
        }
        const etag = `"${createHash('sha256').update(raw).digest('hex')}"`;
        const gzip = await compressFn(raw);
        const next = { sig, raw, gzip, etag };
        if (generation === expectedGen) {
          entry = next;
        }
        return next;
      } catch {
        return null;
      } finally {
        if (inFlight === loadPromise) {
          inFlight = null;
          inFlightSig = null;
        }
      }
    })();

    inFlight = loadPromise;
    inFlightSig = sig;
    return loadPromise;
  }

  function invalidate() {
    generation++;
    entry = null;
    inFlight = null;
    inFlightSig = null;
  }

  return { get, invalidate };
}
