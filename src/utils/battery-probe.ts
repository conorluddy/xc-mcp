import { URL, fileURLToPath } from 'node:url';
import { executeCommandWithArgs } from './command.js';

export function probeBattery() {
  const script = fileURLToPath(new URL('../../scripts/battery.sh', import.meta.url));
  return executeCommandWithArgs('/bin/bash', [script], { timeout: 2000 });
}
