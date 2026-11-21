import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

async function buildServerlessFunctions() {
  console.log('📦 Bundling Vercel serverless functions with esbuild...');

  await esbuild.build({
    entryPoints: [
      { in: resolve(rootDir, 'src/api/interpret.ts'), out: 'interpret' },
      { in: resolve(rootDir, 'src/api/insights.ts'), out: 'insights' },
    ],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    outdir: resolve(rootDir, 'api'),
    sourcemap: false,
    banner: {
      js: '// RealityCheck Serverless Function - Pre-bundled standalone ESM\n',
    },
  });

  console.log('✅ Serverless functions bundled successfully into /api!');
}

buildServerlessFunctions().catch((err) => {
  console.error('❌ Serverless bundling failed:', err);
  process.exit(1);
});
