import { z } from 'zod';
import {
  ClusterSchema,
  DIALECTS,
  DialectEntrySchema,
  DialectNameSchema,
  DomainSchema,
  ScriptChunkSchema,
  TermSchema,
  type Cluster,
  type DialectEntry,
  type DialectName,
  type Domain,
  type ScriptChunk,
  type Term,
} from './schema.ts';

/** Raw JSON as read from /data. File maps are keyed by file name without ".json". */
export interface RawData {
  domains: unknown;
  /** data/terms/<domainId>.json */
  termFiles: Record<string, unknown>;
  /** data/scripts/<domainId>.json */
  scriptFiles: Record<string, unknown>;
  /** data/clusters.json */
  clusters: unknown;
  /** data/dialects/<name>.json */
  dialectFiles: Record<string, unknown>;
  /** data/dialect-names.json */
  dialectNames: unknown;
}

export interface GlossaryData {
  domains: Domain[];
  /** term files in domain order, each file in its own order */
  termFiles: Record<string, Term[]>;
  scriptFiles: Record<string, ScriptChunk[]>;
  clusters: Cluster[];
  dialectFiles: Record<string, DialectEntry[]>;
  /** one per dialect code, in file order */
  dialectNames: DialectName[];
}

export type ValidationResult =
  { ok: true; data: GlossaryData; errors: [] } | { ok: false; data: undefined; errors: string[] };

/**
 * Validates the whole /data layout: every file against its Zod schema, then
 * cross-file rules (unique ids, known domains, related and cluster ids that exist,
 * each file holding the domain it is named after). Collects every error it finds.
 */
export function validateData(raw: RawData): ValidationResult {
  const errors: string[] = [];

  /** Parses each item on its own, so valid items still get the cross-file checks. */
  function parse<T>(schema: z.ZodType<T>, value: unknown, file: string): T[] {
    if (!Array.isArray(value)) {
      errors.push(`${file}: must be a JSON array`);
      return [];
    }
    const items: T[] = [];
    value.forEach((item, i) => {
      const result = schema.safeParse(item);
      if (result.success) {
        items.push(result.data);
        return;
      }
      for (const issue of result.error.issues) {
        errors.push(`${file} at ${[i, ...issue.path].join('.')}: ${issue.message}`);
      }
    });
    return items;
  }

  const domains = parse(DomainSchema, raw.domains, 'domains.json');
  const termFiles = mapValues(raw.termFiles, (v, k) => parse(TermSchema, v, `terms/${k}.json`));
  const scriptFiles = mapValues(raw.scriptFiles, (v, k) =>
    parse(ScriptChunkSchema, v, `scripts/${k}.json`),
  );
  const clusters = parse(ClusterSchema, raw.clusters, 'clusters.json');
  const dialectFiles = mapValues(raw.dialectFiles, (v, k) =>
    parse(DialectEntrySchema, v, `dialects/${k}.json`),
  );

  const dialectNames = parse(DialectNameSchema, raw.dialectNames, 'dialect-names.json');

  // Unique ids within each kind; terms and script lines share one id space.
  const checkUnique = (label: string, entries: [id: string, where: string][]) => {
    const seen = new Map<string, string>();
    for (const [id, where] of entries) {
      const first = seen.get(id);
      if (first) errors.push(`Duplicate ${label} id "${id}" in ${where} (first in ${first})`);
      else seen.set(id, where);
    }
    return new Set(seen.keys());
  };

  const domainIds = checkUnique(
    'domain',
    domains.map((d) => [d.id, 'domains.json']),
  );
  const termIds = new Set(Object.values(termFiles).flatMap((ts) => ts.map((t) => t.id)));
  checkUnique('term/script line', [
    ...Object.entries(termFiles).flatMap(([f, ts]) =>
      ts.map((t): [string, string] => [t.id, `terms/${f}.json`]),
    ),
    ...Object.entries(scriptFiles).flatMap(([f, cs]) =>
      cs.flatMap((c) => c.lines.map((l): [string, string] => [l.id, `scripts/${f}.json`])),
    ),
  ]);
  checkUnique(
    'script chunk',
    Object.entries(scriptFiles).flatMap(([f, cs]) =>
      cs.map((c): [string, string] => [c.id, `scripts/${f}.json`]),
    ),
  );
  checkUnique(
    'cluster',
    clusters.map((c) => [c.id, 'clusters.json']),
  );
  checkUnique(
    'dialect entry',
    Object.entries(dialectFiles).flatMap(([f, es]) =>
      es.map((e): [string, string] => [e.id, `dialects/${f}.json`]),
    ),
  );

  const namedCodes = checkUnique(
    'dialect name',
    dialectNames.map((d) => [d.code, 'dialect-names.json']),
  );
  for (const code of DIALECTS) {
    if (!namedCodes.has(code)) errors.push(`dialect-names.json: missing dialect "${code}"`);
  }

  const checkDomain = (domainId: string, where: string) => {
    if (!domainIds.has(domainId)) errors.push(`${where}: unknown domain "${domainId}"`);
  };

  for (const [file, terms] of Object.entries(termFiles)) {
    checkDomain(file, `terms/${file}.json (file name)`);
    for (const t of terms) {
      const where = `terms/${file}.json term ${t.id}`;
      t.domains.forEach((d) => checkDomain(d, where));
      if (t.domains[0] !== file) {
        errors.push(`${where}: first domain is "${t.domains[0]}" but it is in ${file}.json`);
      }
      for (const r of t.related ?? []) {
        if (!termIds.has(r)) errors.push(`${where}: related id "${r}" does not exist`);
      }
    }
  }

  for (const [file, chunks] of Object.entries(scriptFiles)) {
    checkDomain(file, `scripts/${file}.json (file name)`);
    for (const c of chunks) {
      const where = `scripts/${file}.json chunk ${c.id}`;
      checkDomain(c.domain, where);
      if (c.domain !== file) errors.push(`${where}: domain is "${c.domain}" but file is ${file}`);
    }
  }

  for (const c of clusters) {
    const where = `clusters.json cluster ${c.id}`;
    for (const t of c.terms) {
      if (!termIds.has(t)) errors.push(`${where}: term id "${t}" does not exist`);
    }
    for (const [group, ids] of Object.entries(c.groups ?? {})) {
      for (const t of ids) {
        if (!termIds.has(t))
          errors.push(`${where} group "${group}": term id "${t}" does not exist`);
      }
    }
  }

  if (errors.length) return { ok: false, data: undefined, errors };
  return {
    ok: true,
    data: { domains, termFiles, scriptFiles, clusters, dialectFiles, dialectNames },
    errors: [],
  };
}

function mapValues<T>(
  obj: Record<string, unknown>,
  fn: (value: unknown, key: string) => T,
): Record<string, T> {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fn(v, k)]));
}
