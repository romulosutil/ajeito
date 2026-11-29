import fs from 'node:fs';
import path from 'node:path';
import { replaceMasked } from '../bundler/mask.mjs';

const RUNTIME_FILES = [
  'SKILL.md',
  'package.json',
  'scripts/ajeito-cli.mjs',
  'scripts/ajeito-server.mjs',
  'scripts/ajeito-canvas.js',
  'scripts/ajeito-bundler.mjs',
  'scripts/tailwind-theme-reader.mjs',
];

export function readPackageVersion(text) {
  try {
    const pkg = JSON.parse(text);
    return pkg.name === 'ajeito' && typeof pkg.version === 'string' && pkg.version.trim() ? pkg.version : null;
  } catch {
    return null;
  }
}

export function readInstalledVersion(dir) {
  try {
    return readPackageVersion(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

export function verifyInstallation(dir) {
  const files = new Set(RUNTIME_FILES);
  const errors = [];
  const warnings = [];
  let version = null;
  let skillVersion = null;

  for (const file of files) {
    const absolute = path.join(dir, file);
    let content;
    try {
      const stat = fs.statSync(absolute);
      if (!stat.isFile() || stat.size === 0) throw new Error();
      if (file === 'scripts/ajeito-canvas.js') fs.accessSync(absolute, fs.constants.R_OK);
      else content = fs.readFileSync(absolute, 'utf8');
    } catch {
      errors.push(`Arquivo essencial ausente: ${file} (esperado um arquivo legível e não vazio)`);
      continue;
    }

    if (file === 'package.json') {
      version = readPackageVersion(content);
      if (!version) errors.push('package.json inválido: esperado o pacote ajeito com versão.');
    } else if (file === 'SKILL.md') {
      const frontmatter = content.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? '';
      const named = /^name:[ \t]*(?:ajeito|"ajeito"|'ajeito')[ \t]*\r?$/m.test(frontmatter);
      if (!named || !/^description:[ \t]*\S/m.test(frontmatter)) {
        errors.push('SKILL.md inválido: esperado o nome ajeito e uma descrição no frontmatter.');
      }
      skillVersion = content.match(/\*\*Versão da Skill:\*\*\s*`([^`]+)`/)?.[1] ?? null;
      if (!skillVersion) warnings.push('SKILL.md sem marcador "Versão da Skill"');
      for (const reference of content.match(/\breference\/[\w-]+\.md\b/g) ?? []) files.add(reference);
    } else if (file.endsWith('.mjs')) {
      // Confere os imports estáticos dos módulos distribuídos sem executar código do destino.
      const imports = /^\s*(?:import|export)\s+(?:[\w$\s*{},]+?\s+from\s*)?['"]([^'"\r\n]+)['"]/gm;
      replaceMasked(content, imports, ({ groups: [specifier] }) => {
        if (!specifier.startsWith('./') && !specifier.startsWith('../')) return;
        const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
        if (!dependency.startsWith('../')) files.add(dependency);
      });
    }
  }

  if (version && skillVersion && version !== skillVersion) {
    warnings.push(`versão do SKILL.md (${skillVersion}) difere do package.json (${version})`);
  }
  return { ok: errors.length === 0, errors, warnings, version };
}
