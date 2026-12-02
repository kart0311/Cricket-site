// Bundles crosscheck.ts with esbuild and runs it. Report only: a failure here never blocks the deploy.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = here('./.cache/crosscheck.out.mjs');
await build({ entryPoints: [here('./crosscheck.ts')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' });
process.exit(spawnSync('node', [out], { stdio: 'inherit' }).status ?? 0);
