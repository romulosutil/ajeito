import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseFlagValue } from './args.mjs';

const agents = {
  '--antigravity': ['Google Antigravity', '.agents/skills/ajeito', '.gemini/config/skills/ajeito'],
  '--codex': ['Codex', '.agents/skills/ajeito', '.agents/skills/ajeito'],
  '--claude': ['Claude Code', '.claude/skills/ajeito', '.claude/skills/ajeito'],
  '--gemini': ['Gemini CLI', '.gemini/skills/ajeito', '.gemini/skills/ajeito'],
  '--cursor': ['Cursor', '.cursor/skills/ajeito', '.cursor/skills/ajeito'],
  '--windsurf': ['Windsurf', '.windsurf/skills/ajeito', '.codeium/windsurf/skills/ajeito'],
};

export function customSkillPath(args) {
  if (!args.some((arg) => arg === '--path' || arg.startsWith('--path='))) return null;
  const value = parseFlagValue(args, '--path');
  if (!value || value.startsWith('-')) throw new Error('Informe um diretório após --path.');
  return path.resolve(value);
}

export function installTargets(args, cwd = process.cwd(), home = os.homedir()) {
  const custom = customSkillPath(args);
  if (custom) return [{ label: 'Diretório personalizado', path: custom }];

  const selected = Object.keys(agents).filter((flag) => args.includes(flag));
  if (selected.length > 1) throw new Error(`Escolha um agente por instalação: ${selected.join(', ')}.`);

  const global = args.includes('--global') || args.includes('-g');
  const [name, localDir, globalDir] = agents[selected[0] ?? '--antigravity'];
  const targets = [{
    label: `${name} (${global ? 'Global' : 'Local no projeto'})`,
    path: path.join(global ? home : cwd, global ? globalDir : localDir),
  }];
  // Mantém a descoberta do Claude no modo global legado, sem agente explícito.
  if (global && selected.length === 0 && fs.existsSync(path.join(home, '.claude'))) {
    targets.push({ label: 'Claude Code (Global)', path: path.join(home, agents['--claude'][2]) });
  }
  return targets;
}

export function buildCandidates({ cwd, home, globalOnly, localOnly }) {
  const candidates = [];
  if (!globalOnly) {
    const dirs = new Set([...Object.values(agents).map(([, localDir]) => localDir), '.agent/skills/ajeito']);
    for (const dir of dirs) candidates.push({ label: `Local (${dir})`, path: path.join(cwd, dir) });
  }
  if (!localOnly) {
    for (const [name, , dir] of Object.values(agents)) {
      candidates.push({ label: `Global ${name} (~/${dir})`, path: path.join(home, dir) });
    }
  }
  return candidates;
}
