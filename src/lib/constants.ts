/** Plain constants shared by the schemas and the UI. No Zod here, so the UI bundle stays small. */
export const DOMAIN_GROUPS = ['Insurance & benefits', 'Medical', 'Other'] as const;
export const TERM_SOURCES = ['bank', 'curated', 'user'] as const;
export const DIALECTS = ['eg', 'sd', 'lv', 'iq', 'gulf', 'ye', 'ly', 'tn', 'dz', 'ma'] as const;
