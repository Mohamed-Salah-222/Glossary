import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { parseGlossary } from '../src/lib/schema.ts';

const dataDir = fileURLToPath(new URL('../data/', import.meta.url));
const readJson = (name: string): unknown => JSON.parse(readFileSync(dataDir + name, 'utf8'));

try {
  const { domains, terms } = parseGlossary(readJson('domains.json'), readJson('terms.json'));
  console.log(`Data OK: ${domains.length} domains, ${terms.length} terms.`);
} catch (err) {
  if (err instanceof z.ZodError) {
    console.error('Data validation failed:\n' + z.prettifyError(err));
  } else {
    console.error(err);
  }
  process.exit(1);
}
