/**
 * Validates everything in /data. Runs before every build (and so in CI).
 * Usage: tsx scripts/validate-data.ts [dataDir]
 */
import { fileURLToPath } from 'node:url';
import { validateData } from '../src/lib/validate.ts';
import { readDataDir } from './read-data-dir.ts';

const dir = process.argv[2] ?? fileURLToPath(new URL('../data/', import.meta.url));

let result;
try {
  result = validateData(readDataDir(dir));
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

if (!result.ok) {
  console.error(`Data validation failed (${result.errors.length} errors):`);
  for (const e of result.errors) console.error(`  - ${e}`);
  process.exit(1);
}

const { domains, termFiles, scriptFiles, clusters, dialectFiles } = result.data;
const count = <T>(files: Record<string, T[]>) => Object.values(files).flat().length;
const lines = Object.values(scriptFiles)
  .flat()
  .reduce((n, c) => n + c.lines.length, 0);
console.log(
  `Data OK: ${domains.length} domains, ${count(termFiles)} terms, ` +
    `${count(scriptFiles)} script chunks (${lines} lines), ${clusters.length} clusters, ` +
    `${count(dialectFiles)} dialect entries.`,
);
