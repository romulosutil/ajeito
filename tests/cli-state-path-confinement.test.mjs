import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveConfinedProjectPath } from '../scripts/cli/state-path.mjs';
import { collectCleanTargets, cleanInjectedScript } from '../scripts/cli/clean.mjs';
import { findInjectedFiles } from '../scripts/cli/verify.mjs';
import { injectedDir, findAppDirs } from '../scripts/cli/app-url.mjs';

const CLI_PATH = path.resolve('scripts', 'ajeito-cli.mjs');
const CANARY_HTML = '<html><body><script data-ajeito="true"></script></body></html>\n';

function mkWorkspace() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ajeito-state-confinement-'));
  const project = path.join(base, 'project');
  fs.mkdirSync(project, { recursive: true });
  return {
    base,
    project,
    cleanup: () => fs.rmSync(base, { recursive: true, force: true }),
  };
}

function trySymlink(target, linkPath, type = 'file') {
  try {
    fs.symlinkSync(target, linkPath, type);
    return true;
  } catch (err) {
    if (process.platform === 'win32' && (err?.code === 'EPERM' || err?.code === 'EACCES')) {
      return false;
    }
    throw err;
  }
}

function writeState(projectDir, injectedFile) {
  fs.writeFileSync(
    path.join(projectDir, '.ajeito-state.json'),
    JSON.stringify({ injectedFile }),
    'utf8'
  );
}

function runCli(args, cwd) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    cwd,
    env: { ...process.env, AJEITO_PORT: '47995' },
    timeout: 30_000,
  });
}

describe('resolveConfinedProjectPath: confinamento de caminhos do estado', () => {
  it('aceita caminhos relativos válidos dentro da raiz (inclusive com barras invertidas e raiz symlink)', () => {
    const ws = mkWorkspace();
    try {
      const nested = path.join(ws.project, 'packages', 'site', 'app', 'layout.tsx');
      fs.mkdirSync(path.dirname(nested), { recursive: true });
      fs.writeFileSync(nested, 'export default function Layout() {}');

      assert.equal(
        resolveConfinedProjectPath(ws.project, 'packages/site/app/layout.tsx'),
        nested
      );
      assert.equal(
        resolveConfinedProjectPath(ws.project, './packages/site/app/layout.tsx'),
        nested
      );
      assert.equal(
        resolveConfinedProjectPath(ws.project, 'packages\\site\\app\\layout.tsx'),
        nested
      );
      // Caminho ainda inexistente sob ancestral válido dentro da raiz
      assert.equal(
        resolveConfinedProjectPath(ws.project, 'packages/site/app/future.html'),
        path.join(ws.project, 'packages', 'site', 'app', 'future.html')
      );

      // Raiz do projeto acessada por symlink (ex.: /var -> /private/var no macOS)
      const rootLink = path.join(ws.base, 'project-link');
      if (trySymlink(ws.project, rootLink, 'dir')) {
        assert.equal(
          resolveConfinedProjectPath(rootLink, 'packages/site/app/layout.tsx'),
          path.join(rootLink, 'packages', 'site', 'app', 'layout.tsx')
        );
      }

      // Symlink interno apontando para outro arquivo dentro da mesma raiz
      const internalLink = path.join(ws.project, 'internal-link.tsx');
      if (trySymlink(nested, internalLink, 'file')) {
        assert.equal(
          resolveConfinedProjectPath(ws.project, 'internal-link.tsx'),
          internalLink
        );
      }
    } finally {
      ws.cleanup();
    }
  });

  it('rejeita valores inválidos, nulos, absolutos, com bytes de controle ou traversal', () => {
    const ws = mkWorkspace();
    try {
      const outside = path.join(ws.base, 'outside-canary.html');
      fs.writeFileSync(outside, CANARY_HTML);

      const badInputs = [
        null,
        undefined,
        123,
        {},
        '',
        '.',
        './',
        '../outside-canary.html',
        '..\\outside-canary.html',
        'sub/../../outside-canary.html',
        'sub/../index.html',
        outside,
        '/etc/passwd',
        'C:\\outside-canary.html',
        'C:/outside-canary.html',
        'C:outside-canary.html',
        '\\\\server\\share\\index.html',
        'index.html\0.txt',
        'index.html\n',
      ];
      for (const bad of badInputs) {
        assert.equal(
          resolveConfinedProjectPath(ws.project, bad),
          null,
          `deveria rejeitar ${JSON.stringify(bad)}`
        );
      }
      assert.equal(resolveConfinedProjectPath('', 'index.html'), null);
      assert.equal(resolveConfinedProjectPath(path.join(ws.base, 'missing-root'), 'index.html'), null);
    } finally {
      ws.cleanup();
    }
  });

  it('rejeita symlinks que escapam da raiz do projeto (arquivo, diretório, dangling ou raiz)', () => {
    const ws = mkWorkspace();
    try {
      const outsideFile = path.join(ws.base, 'outside-canary.html');
      fs.writeFileSync(outsideFile, CANARY_HTML);
      const outsideDir = path.join(ws.base, 'outside-dir');
      fs.mkdirSync(outsideDir);
      fs.writeFileSync(path.join(outsideDir, 'index.html'), CANARY_HTML);

      const fileLink = path.join(ws.project, 'escape-file.html');
      if (trySymlink(outsideFile, fileLink, 'file')) {
        assert.equal(resolveConfinedProjectPath(ws.project, 'escape-file.html'), null);
      }

      const dirLink = path.join(ws.project, 'escape-dir');
      if (trySymlink(outsideDir, dirLink, 'dir')) {
        assert.equal(resolveConfinedProjectPath(ws.project, 'escape-dir/index.html'), null);
        assert.equal(resolveConfinedProjectPath(ws.project, 'escape-dir/nonexistent.html'), null);
      }

      const danglingLink = path.join(ws.project, 'dangling.html');
      if (trySymlink(path.join(ws.base, 'does-not-exist.html'), danglingLink, 'file')) {
        assert.equal(resolveConfinedProjectPath(ws.project, 'dangling.html'), null);
      }

      const selfLink = path.join(ws.project, 'self-root');
      if (trySymlink(ws.project, selfLink, 'dir')) {
        assert.equal(resolveConfinedProjectPath(ws.project, 'self-root'), null);
      }
    } finally {
      ws.cleanup();
    }
  });
});

describe('collectCleanTargets, findInjectedFiles, cleanInjectedScript e injectedDir', () => {
  it('ignoram traversal relativo, caminho absoluto e symlink fora da raiz', () => {
    const ws = mkWorkspace();
    try {
      const outsideFile = path.join(ws.base, 'outside-canary.html');
      fs.writeFileSync(outsideFile, CANARY_HTML);
      fs.writeFileSync(
        path.join(ws.base, 'package.json'),
        JSON.stringify({ scripts: { dev: 'vite --port 5199' } })
      );

      const cases = ['../outside-canary.html', outsideFile];
      const symPath = path.join(ws.project, 'escape-canary.html');
      if (trySymlink(outsideFile, symPath, 'file')) {
        cases.push('escape-canary.html');
      }

      const originalCwd = process.cwd();
      for (const injectedFile of cases) {
        writeState(ws.project, injectedFile);

        const targets = collectCleanTargets(ws.project);
        assert.equal(targets.has(outsideFile), false, `collectCleanTargets não deve incluir ${injectedFile}`);
        assert.equal(targets.has(symPath), false, `collectCleanTargets não deve incluir symlink ${injectedFile}`);
        assert.deepEqual(findInjectedFiles(ws.project), []);
        assert.equal(injectedDir(ws.project), null);
        assert.deepEqual(findAppDirs(ws.project), []);

        process.chdir(ws.project);
        try {
          const origLog = console.log;
          console.log = () => {};
          let res;
          try {
            res = cleanInjectedScript({ json: true });
          } finally {
            console.log = origLog;
          }
          assert.deepEqual(res.cleaned, []);
          assert.deepEqual(res.remaining, []);
        } finally {
          process.chdir(originalCwd);
        }

        assert.equal(
          fs.readFileSync(outsideFile, 'utf8'),
          CANARY_HTML,
          `outside-canary.html deve permanecer intacto para ${injectedFile}`
        );
      }
    } finally {
      ws.cleanup();
    }
  });

  it('continuam funcionando para injectedFile legítimo dentro da raiz', () => {
    const ws = mkWorkspace();
    try {
      const customEntry = path.join(ws.project, 'packages', 'web', 'custom-entry.html');
      fs.mkdirSync(path.dirname(customEntry), { recursive: true });
      fs.writeFileSync(customEntry, CANARY_HTML);
      writeState(ws.project, 'packages/web/custom-entry.html');

      assert.equal(collectCleanTargets(ws.project).has(customEntry), true);
      assert.deepEqual(findInjectedFiles(ws.project), [path.join('packages', 'web', 'custom-entry.html')]);
      assert.equal(injectedDir(ws.project), path.dirname(customEntry));
    } finally {
      ws.cleanup();
    }
  });

  it('reprodução CLI: verify reporta injected=false e clean preserva ../outside-canary.html', () => {
    const ws = mkWorkspace();
    try {
      const outsideCanary = path.join(ws.base, 'outside-canary.html');
      fs.writeFileSync(outsideCanary, CANARY_HTML);
      writeState(ws.project, '../outside-canary.html');

      const verifyRes = runCli(['verify', '--json', '--no-toast'], ws.project);
      assert.equal(verifyRes.status, 0, verifyRes.stderr);
      const verifyJson = JSON.parse(verifyRes.stdout);
      assert.equal(verifyJson.tag.injected, false);
      assert.deepEqual(verifyJson.tag.files, []);

      const cleanRes = runCli(['clean', '--json'], ws.project);
      assert.equal(cleanRes.status, 0, cleanRes.stderr);
      const cleanJson = JSON.parse(cleanRes.stdout);
      assert.equal(cleanJson.ok, true);
      assert.deepEqual(cleanJson.cleaned, []);
      assert.deepEqual(cleanJson.remaining, []);
      assert.equal(fs.readFileSync(outsideCanary, 'utf8'), CANARY_HTML);
    } finally {
      ws.cleanup();
    }
  });
});
