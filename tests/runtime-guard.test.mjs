/**
 * Ajeito — Guard de produção do canvas (src-canvas/core/runtime-guard.ts).
 * A tag `<script data-ajeito>` pode escapar para um deploy: o canvas só monta em host de
 * desenvolvimento/LAN ou com `data-ajeito-allow-host`. Tabela de hosts executada de verdade.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPureModule } from './helpers/ts-modules.mjs';

const guard = await loadPureModule('src-canvas/core/runtime-guard.ts');
const indexTs = fs.readFileSync('src-canvas/index.ts', 'utf8');
const bundle = fs.readFileSync('scripts/ajeito-canvas.js', 'utf8');

describe('runtime-guard — tabela de hosts', () => {
  const allowed = [
    'localhost',
    'LOCALHOST',
    '127.0.0.1',
    '127.0.1.5',
    '[::1]',
    '::1',
    '0.0.0.0',
    'app.localhost',
    'meu-app.test.localhost',
    '192.168.0.10',
    '192.168.255.255',
    '10.0.0.5',
    '10.255.1.2',
    '172.16.0.1',
    '172.31.255.254',
    '169.254.10.20',
    'macbook.local',
    'fd12:3456::1',
    'fe80::1',
    'localhost.',
  ];
  const blocked = [
    'example.com',
    'meusite.com.br',
    'app.vercel.app',
    'localhost.example.com',
    'evil-localhost.com',
    '8.8.8.8',
    '172.32.0.1',
    '172.15.0.1',
    '192.169.0.1',
    '11.0.0.1',
    '256.1.1.1',
    '2001:4860:4860::8888',
    'local',
  ];

  for (const hostname of allowed) {
    it(`monta em ${hostname}`, () => {
      assert.equal(guard.evaluateRuntimeGuard({ hostname, protocol: 'http:' }).allowed, true);
    });
  }
  for (const hostname of blocked) {
    it(`NÃO monta em ${hostname}`, () => {
      const d = guard.evaluateRuntimeGuard({ hostname, protocol: 'https:' });
      assert.equal(d.allowed, false);
      assert.equal(d.reason, 'blocked-host');
    });
  }

  it('data-ajeito-allow-host libera qualquer host (opt-in explícito)', () => {
    const d = guard.evaluateRuntimeGuard({ hostname: 'example.com', protocol: 'https:', allowHostAttr: true });
    assert.deepEqual(d, { allowed: true, reason: 'allow-host-attr' });
  });

  it('file: e hostname vazio (página aberta do disco) montam', () => {
    assert.equal(guard.evaluateRuntimeGuard({ hostname: '', protocol: 'file:' }).allowed, true);
    assert.equal(guard.evaluateRuntimeGuard({ hostname: '' }).allowed, true);
  });
});

describe('runtime-guard — ambiente e aviso', () => {
  const tag = (attrs) => ({ hasAttribute: (n) => attrs.includes(n) });

  it('usa o endereço da tag injetada e mantém o servidor padrão para cópias locais do bundle', () => {
    const script = (src) => ({ getAttribute: (name) => name === 'src' ? src : null });
    assert.equal(guard.resolveAjeitoServerUrl(script('http://127.0.0.1:6450/ajeito-canvas.js')), 'http://127.0.0.1:6450');
    assert.equal(guard.resolveAjeitoServerUrl(script('https://dev.local/ajeito-canvas.js?v=1')), 'https://dev.local');
    for (const src of [null, './ajeito-canvas.js', 'file:///C:/projeto/ajeito-canvas.js']) {
      assert.equal(guard.resolveAjeitoServerUrl(script(src)), 'http://localhost:4747');
    }
    assert.equal(guard.resolveAjeitoServerUrl(null), 'http://localhost:4747');
  });

  it('checkRuntimeEnvironment lê location e o atributo da tag', () => {
    const prod = { location: { hostname: 'loja.com', protocol: 'https:' } };
    assert.equal(guard.checkRuntimeEnvironment(prod, tag(['data-ajeito'])).allowed, false);
    assert.equal(guard.checkRuntimeEnvironment(prod, tag(['data-ajeito', 'data-ajeito-allow-host'])).allowed, true);
    assert.equal(guard.checkRuntimeEnvironment({ location: { hostname: 'localhost', protocol: 'http:' } }, null).allowed, true);
  });

  it('fora do navegador (sem location) não bloqueia', () => {
    assert.equal(guard.checkRuntimeEnvironment(undefined, null).allowed, true);
    assert.equal(guard.checkRuntimeEnvironment({}, null).allowed, true);
  });

  it('findAjeitoScriptTag prefere o currentScript com data-ajeito e cai no querySelector', () => {
    const current = tag(['data-ajeito']);
    const other = tag(['data-ajeito']);
    const doc = { querySelector: (sel) => (sel === 'script[data-ajeito]' ? other : null) };
    assert.equal(guard.findAjeitoScriptTag(doc, current), current);
    assert.equal(guard.findAjeitoScriptTag(doc, tag([])), other);
    assert.equal(guard.findAjeitoScriptTag(doc, null), other);
    assert.equal(guard.findAjeitoScriptTag(undefined, null), null);
  });

  it('o aviso é pt-BR, cita o host, `ajeito clean` e o atributo de liberação', () => {
    const msg = guard.buildRuntimeGuardWarning('loja.com');
    assert.match(msg, /\[Ajeito\]/);
    assert.match(msg, /loja\.com/);
    assert.match(msg, /ajeito clean/);
    assert.match(msg, /data-ajeito-allow-host/);
    assert.match(msg, /NÃO montado/);
  });
});

describe('runtime-guard — integração no bootstrap (fonte e bundle)', () => {
  it('o construtor avalia o guard ANTES de criar UI/SSE e sai cedo, com um único console.warn', () => {
    for (const text of [indexTs, bundle]) {
      const ctor = text.indexOf('checkRuntimeEnvironment(');
      const firstUi = text.indexOf('new ShadowHost()');
      const sse = text.indexOf('new AjeitoSSEClient(');
      assert.ok(ctor > 0 && firstUi > ctor && sse > ctor, 'guard deve vir antes de ShadowHost e SSE');
      assert.match(text, /__AJEITO_GUARD_WARNED__/);
      assert.match(text, /console\.warn\(buildRuntimeGuardWarning\(/);
    }
  });

  it('a tag é capturada na avaliação do script (currentScript), não no mount', () => {
    assert.match(indexTs, /const AJEITO_BOOT_SCRIPT[^=]*=\s*typeof document !== 'undefined' \? findAjeitoScriptTag\(document, document\.currentScript\)/);
    assert.match(bundle, /const AJEITO_BOOT_SCRIPT\s*=/);
  });

  it('instância bloqueada é inerte: não conecta SSE nem busca tema (executa o construtor real)', async () => {
    // Executa o trecho do construtor até o `return` do guard (fecha o if) com stubs: só o warn acontece.
    const calls = [];
    const warn = [];
    const win = { location: { hostname: 'prod.example.com', protocol: 'https:' } };
    const ctorStart = bundle.indexOf('constructor() {', bundle.indexOf('class AjeitoCanvasApp'));
    const guardEnd = bundle.indexOf('return;', ctorStart);
    assert.ok(ctorStart > 0 && guardEnd > ctorStart);
    const body = bundle.slice(ctorStart + 'constructor() {'.length, guardEnd + 'return;'.length);
    const fn = new Function(
      'window',
      'console',
      'checkRuntimeEnvironment',
      'buildRuntimeGuardWarning',
      'AJEITO_BOOT_SCRIPT',
      `const self = { blockedByRuntimeGuard: false };
       (function () { ${body} } }).call(self);
       return self;`
    );
    const consoleStub = { warn: (m) => warn.push(m) };
    const self1 = fn(win, consoleStub, guard.checkRuntimeEnvironment, guard.buildRuntimeGuardWarning, null);
    const self2 = fn(win, consoleStub, guard.checkRuntimeEnvironment, guard.buildRuntimeGuardWarning, null);
    assert.equal(self1.blockedByRuntimeGuard, true);
    assert.equal(self2.blockedByRuntimeGuard, true);
    assert.equal(warn.length, 1, 'um único console.warn mesmo com duas instâncias');
    assert.deepEqual(calls, []);
  });
});
