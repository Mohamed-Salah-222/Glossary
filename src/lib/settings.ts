import { DIALECTS } from './constants.ts';
import type { Dialect } from './schema.ts';

/** localStorage keys (prefixed with "ig:" by storage.ts). */
export const KEYS = {
  callType: 'callType',
  dialect: 'patientDialect',
  output: 'output',
  fontSize: 'fontSize',
  split: 'split',
} as const;

export type PatientDialect = Dialect | 'unknown';
export const PATIENT_DIALECTS: readonly PatientDialect[] = ['unknown', ...DIALECTS];

export const OUTPUTS = ['eg', 'msa'] as const;
export type Output = (typeof OUTPUTS)[number];

export const FONT = { min: 15, max: 30, default: 20, step: 2 } as const;
/** Left pane width in percent. */
export const SPLIT = { min: 30, max: 80, default: 60, step: 2 } as const;
