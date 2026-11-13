/**
 * Ajeito CLI — utilitário de git compartilhado por `install` e `update`.
 */

import { execSync } from 'node:child_process';

export function checkGitInstalled() {
  try {
    execSync('git --version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}
