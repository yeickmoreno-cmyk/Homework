// Lee .env y genera src/environments/environment.ts
// Se ejecuta automáticamente antes de `npm start` y `npm run build`.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = resolve(root, '.env');

const vars = { ...process.env };
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (m && !line.trim().startsWith('#')) {
      vars[m[1]] = (m[2] ?? '').replace(/^['"]|['"]$/g, '');
    }
  }
}

const apiKey = vars.GIPHY_API_KEY;
if (!apiKey) {
  console.error('\n✖ Falta GIPHY_API_KEY. Copia .env.example a .env y pega tu API key.\n');
  process.exit(1);
}

const out = resolve(root, 'src/environments/environment.ts');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  `// ARCHIVO GENERADO por scripts/set-env.mjs — no editar a mano.
export const environment = {
  giphyApiKey: ${JSON.stringify(apiKey)},
  giphyBaseUrl: 'https://api.giphy.com/v1',
};
`
);
console.log('✔ environment.ts generado desde .env');
