import { z } from 'zod';

export const DomainSchema = z.strictObject({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const TermSchema = z.strictObject({
  id: z.string().regex(/^t\d+$/),
  en: z.string().min(1),
  ar_eg: z.string().min(1),
  domains: z.array(z.string().min(1)).min(1),
  source: z.string().min(1),
  reviewed: z.boolean(),
  section: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});

export type Domain = z.infer<typeof DomainSchema>;
export type Term = z.infer<typeof TermSchema>;

export interface Glossary {
  domains: Domain[];
  terms: Term[];
}

/**
 * Parses raw JSON for domains and terms and checks cross-references:
 * unique ids and every term domain must exist in domains.
 * Throws a ZodError describing every problem found.
 */
export function parseGlossary(rawDomains: unknown, rawTerms: unknown): Glossary {
  return z
    .object({
      domains: z.array(DomainSchema),
      terms: z.array(TermSchema),
    })
    .superRefine(({ domains, terms }, ctx) => {
      const domainIds = new Set<string>();
      domains.forEach((d, i) => {
        if (domainIds.has(d.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['domains', i, 'id'],
            message: `Duplicate domain id "${d.id}"`,
          });
        }
        domainIds.add(d.id);
      });

      const termIds = new Set<string>();
      terms.forEach((t, i) => {
        if (termIds.has(t.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['terms', i, 'id'],
            message: `Duplicate term id "${t.id}"`,
          });
        }
        termIds.add(t.id);
        t.domains.forEach((d, j) => {
          if (!domainIds.has(d)) {
            ctx.addIssue({
              code: 'custom',
              path: ['terms', i, 'domains', j],
              message: `Term "${t.id}" references unknown domain "${d}"`,
            });
          }
        });
      });
    })
    .parse({ domains: rawDomains, terms: rawTerms });
}
