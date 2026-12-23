import { z } from 'zod';
import { DIALECTS, DOMAIN_GROUPS, TERM_SOURCES } from './constants.ts';

export { DIALECTS, DOMAIN_GROUPS, TERM_SOURCES };

/** A string with at least one non-whitespace character. Never trims or alters the text. */
const text = z.string().regex(/\S/, 'must not be empty');
const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, 'invalid id');

export const DomainGroupSchema = z.enum(DOMAIN_GROUPS);

export const DomainSchema = z.strictObject({
  id,
  label: text,
  group: DomainGroupSchema,
});

export const TermSchema = z.strictObject({
  id,
  en: text,
  ar_eg: text,
  ar_msa: text.optional(),
  domains: z.array(id).min(1),
  section: text.optional(),
  note: text.optional(),
  related: z.array(id).optional(),
  source: z.enum(TERM_SOURCES),
  reviewed: z.boolean(),
});

export const ScriptLineSchema = z.strictObject({
  id,
  en: text,
  ar_eg: text,
  ar_msa: text.optional(),
  source: z.enum(TERM_SOURCES),
  reviewed: z.boolean(),
});

export const ScriptChunkSchema = z.strictObject({
  id,
  domain: id,
  title: text,
  lines: z.array(ScriptLineSchema).min(1),
});

export const ClusterSchema = z.strictObject({
  id,
  label: text,
  terms: z.array(id),
  groups: z.record(text, z.array(id)).optional(),
});

export const DialectEntrySchema = z.strictObject({
  id,
  dialect: z.enum(DIALECTS),
  word: text,
  translit: text.optional(),
  meaning_en: text,
  meaning_eg: text.optional(),
  meaning_msa: text.optional(),
  /** Explanation of how this word misleads (e.g. it means something else in Egyptian). */
  false_friend: text.optional(),
  source: text,
  /** Unverified entries are allowed; the UI must show that they are unverified. */
  verified: z.boolean(),
});

/** Display names for the dialect codes (data/dialect-names.json). */
export const DialectNameSchema = z.strictObject({
  code: z.enum(DIALECTS),
  en: text,
  ar: text,
});

export type DomainGroup = z.infer<typeof DomainGroupSchema>;
export type Domain = z.infer<typeof DomainSchema>;
export type Term = z.infer<typeof TermSchema>;
export type ScriptLine = z.infer<typeof ScriptLineSchema>;
export type ScriptChunk = z.infer<typeof ScriptChunkSchema>;
export type Cluster = z.infer<typeof ClusterSchema>;
export type Dialect = (typeof DIALECTS)[number];
export type DialectEntry = z.infer<typeof DialectEntrySchema>;
export type DialectName = z.infer<typeof DialectNameSchema>;
