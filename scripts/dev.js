import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const children = [
  ['backend', ['--watch', 'src/server.js']],
  ['frontend', ['node_modules/vite/bin/vite.js', '--host', '0.0.0.0']]
].map(([name, args]) => spawn(process.execPath, args, {
  cwd: fileURLToPath(new URL('../' + name + '/', import.meta.url)),
  stdio: 'inherit', env: process.env
}));
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const child of children) {
  child.on('error', () => stop(1));
  child.on('exit', code => stop(code ?? 1));
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
