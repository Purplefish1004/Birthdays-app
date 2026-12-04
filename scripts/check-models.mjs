#!/usr/bin/env node
/**
 * Lists the Gemini models your key can reach, so you can pick real IDs for
 * GEMINI_TEXT_MODEL / GEMINI_IMAGE_MODEL instead of guessing.
 *
 *   npm run check:models
 */
import { readFileSync, existsSync } from 'node:fs';

function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

loadEnv();
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error('GEMINI_API_KEY is not set. Put it in .env.local first.');
  process.exit(1);
}

const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
  headers: { 'x-goog-api-key': key },
});

if (!res.ok) {
  console.error(`Request failed (${res.status}):`, (await res.text()).slice(0, 500));
  process.exit(1);
}

const { models = [] } = await res.json();
const usable = models.filter((m) => m.supportedGenerationMethods?.includes('generateContent'));

console.log(`\n${usable.length} models support generateContent:\n`);
for (const m of usable) {
  const id = m.name.replace('models/', '');
  const image = /image/i.test(id) ? '  ← image capable' : '';
  console.log(`  ${id.padEnd(44)} ${m.displayName ?? ''}${image}`);
}
console.log('\nSet GEMINI_TEXT_MODEL and GEMINI_IMAGE_MODEL in .env.local from this list.\n');
