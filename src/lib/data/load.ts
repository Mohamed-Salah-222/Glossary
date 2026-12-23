/**
 * All glossary data, bundled at build time. Nothing is fetched at runtime.
 *
 * The data is validated by scripts/validate-data.ts before every build, so in
 * production it is used as-is. In dev and tests it is validated again on load
 * so that bad edits to /data show up immediately.
 */
import rawDomains from '../../../data/domains.json';
import rawClusters from '../../../data/clusters.json';
import rawDialectNames from '../../../data/dialect-names.json';
import { DOMAIN_GROUPS } from '../constants.ts';
import type {
  Cluster,
  DialectEntry,
  DialectName,
  Domain,
  DomainGroup,
  ScriptChunk,
  Term,
} from '../schema.ts';
import type { GlossaryData, RawData } from '../validate.ts';

const glob = (modules: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(modules).map(([path, value]) => [
      path.slice(path.lastIndexOf('/') + 1, -'.json'.length),
      value,
    ]),
  );

const raw: RawData = {
  domains: rawDomains,
  termFiles: glob(import.meta.glob('../../../data/terms/*.json', { eager: true, import: 'default' })),
  scriptFiles: glob(
    import.meta.glob('../../../data/scripts/*.json', { eager: true, import: 'default' }),
  ),
  clusters: rawClusters,
  dialectFiles: glob(
    import.meta.glob('../../../data/dialects/*.json', { eager: true, import: 'default' }),
  ),
  dialectNames: rawDialectNames,
};

// Dev and tests only. The dynamic import keeps Zod and the validator out of the
// production bundle; the build already validated the data (scripts/validate-data.ts).
if (import.meta.env.DEV) {
  const { validateData } = await import('../validate.ts');
  const result = validateData(raw);
  if (!result.ok) throw new Error(`Invalid glossary data:\n${result.errors.join('\n')}`);
}

const data = raw as unknown as GlossaryData;

const domains: readonly Domain[] = data.domains;
const domainOrder = new Map(domains.map((d, i) => [d.id, i]));
const byDomainOrder = (a: string, b: string) =>
  (domainOrder.get(a) ?? Infinity) - (domainOrder.get(b) ?? Infinity);

/** Every term, grouped by its file (first domain) in domain order. */
const allTerms: readonly Term[] = Object.keys(data.termFiles)
  .sort(byDomainOrder)
  .flatMap((file) => data.termFiles[file] ?? []);

/** domainId -> terms that list that domain anywhere in `domains`. */
const termsByDomain = new Map<string, Term[]>();
for (const term of allTerms) {
  for (const d of term.domains) {
    const list = termsByDomain.get(d) ?? [];
    list.push(term);
    termsByDomain.set(d, list);
  }
}

const scriptsByDomain = new Map<string, ScriptChunk[]>();
for (const chunk of Object.values(data.scriptFiles).flat()) {
  const list = scriptsByDomain.get(chunk.domain) ?? [];
  list.push(chunk);
  scriptsByDomain.set(chunk.domain, list);
}

const domainsByGroup: readonly { group: DomainGroup; domains: readonly Domain[] }[] =
  DOMAIN_GROUPS.map((group) => ({ group, domains: domains.filter((d) => d.group === group) }));

const clusters: readonly Cluster[] = data.clusters;
const dialectEntries: readonly DialectEntry[] = Object.values(data.dialectFiles).flat();

const EMPTY: readonly never[] = [];

/** All domains, in display order. */
export const getDomains = (): readonly Domain[] => domains;

/** Domains split by group, groups in fixed order: Insurance & benefits, Medical, Other. */
export const getDomainsByGroup = () => domainsByGroup;

/** Terms in a domain, including terms whose first domain is elsewhere. */
export const getTerms = (domainId: string): readonly Term[] =>
  termsByDomain.get(domainId) ?? EMPTY;

/** Script chunks for a domain, in file order. */
export const getScripts = (domainId: string): readonly ScriptChunk[] =>
  scriptsByDomain.get(domainId) ?? EMPTY;

/** Every term exactly once (script lines are not included). */
export const getAllTerms = (): readonly Term[] => allTerms;

export const getClusters = (): readonly Cluster[] => clusters;

/** The 10 dialect codes with English and Arabic display names. */
export const getDialectNames = (): readonly DialectName[] => data.dialectNames;

export const getDialectEntries = (): readonly DialectEntry[] => dialectEntries;
