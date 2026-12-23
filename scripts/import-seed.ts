/**
 * One-time migration from the seed layout (data/terms.json) to the Phase 1 layout:
 *
 *   data/domains.json        domains with a "group", reordered
 *   data/scripts/rr.json     sectioned "rr" terms, as ScriptChunks
 *   data/terms/<domain>.json remaining terms, split by their first domain
 *
 * It has already been run. Its output predates later fixes (script lines now also carry
 * source and reviewed; see "Data fixes after Phase 1"). It is kept for reference and refuses to run again once
 * data/terms.json is gone. It never changes English or Arabic text, and checks that
 * after writing.
 *
 * Usage: npx tsx scripts/import-seed.ts
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('../data/', import.meta.url));
const path = (p: string) => dataDir + p;

const GROUPS = {
  'Insurance & benefits': ['rr', 'ins', 'claims', 'snap', 'wic', 'bank', 'social', 'legal'],
  Medical: [
    'pcp',
    'im',
    'anes',
    'cardio',
    'dental',
    'derm',
    'endo',
    'ent',
    'er',
    'eye',
    'gi',
    'neuro',
    'ob',
    'onc',
    'ortho',
    'peds',
    'pharm',
    'pt',
    'psych',
    'pulm',
    'surg',
    'uro',
    'med',
  ],
  Other: ['general'],
} as const;

interface SeedDomain {
  id: string;
  label: string;
}
interface SeedTerm {
  id: string;
  en: string;
  ar_eg: string;
  domains: string[];
  section?: string;
  [key: string]: unknown;
}

function fail(message: string): never {
  console.error(`import-seed: ${message}`);
  process.exit(1);
}

const readJson = <T>(p: string): T => JSON.parse(readFileSync(path(p), 'utf8')) as T;
const writeJson = (p: string, value: unknown) =>
  writeFileSync(path(p), JSON.stringify(value, null, 1) + '\n', 'utf8');

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

if (!existsSync(path('terms.json'))) {
  fail('data/terms.json not found. The seed has already been imported; nothing to do.');
}

const seedDomains = readJson<SeedDomain[]>('domains.json');
const seedTerms = readJson<SeedTerm[]>('terms.json');

console.log('Before:');
console.log(`  domains:      ${seedDomains.length}`);
console.log(`  terms.json:   ${seedTerms.length}`);
console.log(`  with section: ${seedTerms.filter((t) => t.section).length}`);

// --- a. Domains: add group and reorder -------------------------------------------------

const orderedIds: string[] = Object.values(GROUPS).flat();
const groupOf = new Map<string, string>(
  Object.entries(GROUPS).flatMap(([group, ids]) => ids.map((id) => [id, group] as const)),
);
const seedById = new Map(seedDomains.map((d) => [d.id, d]));

const missing = seedDomains.map((d) => d.id).filter((id) => !groupOf.has(id));
const extra = orderedIds.filter((id) => !seedById.has(id));
const dupes = orderedIds.filter((id, i) => orderedIds.indexOf(id) !== i);
if (missing.length) fail(`domains missing from the group list: ${missing.join(', ')}`);
if (extra.length) fail(`group list has domains not in domains.json: ${extra.join(', ')}`);
if (dupes.length) fail(`group list repeats domains: ${dupes.join(', ')}`);
if (seedById.size !== seedDomains.length) fail('domains.json has duplicate ids');

const domains = orderedIds.map((id) => {
  const d = seedById.get(id);
  const group = groupOf.get(id);
  if (!d || !group) fail(`domain ${id} not found`);
  return { id: d.id, label: d.label, group };
});

// --- b. Sectioned rr terms -> ScriptChunks ---------------------------------------------

const isScriptLine = (t: SeedTerm) => t.domains.includes('rr') && t.section !== undefined;

interface Chunk {
  id: string;
  domain: string;
  title: string;
  lines: { id: string; en: string; ar_eg: string; ar_msa?: string }[];
}
const chunks = new Map<string, Chunk>();
for (const t of seedTerms.filter(isScriptLine)) {
  const title = t.section ?? fail(`term ${t.id} has no section`);
  let chunk = chunks.get(title);
  if (!chunk) {
    chunk = { id: `rr-${slugify(title)}`, domain: 'rr', title, lines: [] };
    chunks.set(title, chunk);
  }
  const line: Chunk['lines'][number] = { id: t.id, en: t.en, ar_eg: t.ar_eg };
  if (typeof t.ar_msa === 'string') line.ar_msa = t.ar_msa;
  chunk.lines.push(line);
  if (t.domains.length > 1) {
    console.warn(
      `  note: ${t.id} also had domains [${t.domains.slice(1).join(', ')}]; script lines keep only "rr".`,
    );
  }
}
const scripts = [...chunks.values()];
const chunkIds = scripts.map((c) => c.id);
if (new Set(chunkIds).size !== chunkIds.length) fail('two sections produce the same chunk id');

// --- c. Remaining terms -> data/terms/<firstDomain>.json -------------------------------

const remaining = seedTerms.filter((t) => !isScriptLine(t));
const termFiles = new Map<string, SeedTerm[]>();
for (const t of remaining) {
  const first = t.domains[0];
  if (!first || !groupOf.has(first)) fail(`term ${t.id} has unknown first domain "${first}"`);
  const list = termFiles.get(first) ?? [];
  list.push(t);
  termFiles.set(first, list);
}

// --- Write ------------------------------------------------------------------------------

mkdirSync(path('scripts'), { recursive: true });
mkdirSync(path('terms'), { recursive: true });
writeJson('domains.json', domains);
writeJson('scripts/rr.json', scripts);
for (const id of orderedIds) {
  const list = termFiles.get(id);
  if (list) writeJson(`terms/${id}.json`, list);
}

// --- Verify: re-read everything and compare text with the seed ---------------------------

const written = new Map<string, { en: string; ar_eg: string }>();
const addWritten = (item: { id: string; en: string; ar_eg: string }) => {
  if (written.has(item.id)) fail(`id ${item.id} written twice`);
  written.set(item.id, item);
};
for (const c of readJson<Chunk[]>('scripts/rr.json')) c.lines.forEach(addWritten);
for (const id of termFiles.keys()) readJson<SeedTerm[]>(`terms/${id}.json`).forEach(addWritten);

for (const t of seedTerms) {
  const w = written.get(t.id);
  if (!w) fail(`term ${t.id} is missing after import`);
  if (w.en !== t.en || w.ar_eg !== t.ar_eg) fail(`text of ${t.id} changed during import`);
}
for (const d of readJson<{ id: string; label: string }[]>('domains.json')) {
  if (seedById.get(d.id)?.label !== d.label) fail(`label of domain ${d.id} changed`);
}

const lineCount = scripts.reduce((n, c) => n + c.lines.length, 0);
const total = remaining.length + lineCount;
if (total !== seedTerms.length || written.size !== seedTerms.length) {
  fail(`count mismatch: ${remaining.length} terms + ${lineCount} lines != ${seedTerms.length}`);
}

rmSync(path('terms.json'));

console.log('After:');
console.log(`  domains:      ${domains.length}`);
for (const [group, ids] of Object.entries(GROUPS)) console.log(`    ${group}: ${ids.length}`);
console.log(`  script chunks: ${scripts.length}`);
for (const c of scripts) console.log(`    ${c.id}: ${c.lines.length} lines`);
console.log(`  script lines: ${lineCount}`);
console.log(`  terms:        ${remaining.length} in ${termFiles.size} files`);
console.log(
  `  total:        ${remaining.length} + ${lineCount} = ${total} (seed: ${seedTerms.length})`,
);
console.log('Removed data/terms.json.');
