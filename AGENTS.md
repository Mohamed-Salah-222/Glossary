# AGENTS.md

Rules for anyone (human or AI agent) working in this repository.

## Product

An offline English <> Arabic glossary for phone interpreters, used live during calls on a second monitor.

## Hard rules

- **100% client-side.** No backend, no accounts, no analytics, no third-party requests at runtime, no AI or LLM calls.
- **No patient data.** The app stores and sends no patient data. Never write "HIPAA compliant" anywhere; the only allowed wording is "Stores and sends no patient data."
- **Languages:** English and Arabic only. Arabic text always renders with `dir="rtl"`.
- **Speed is the top feature:** search must update on every keystroke with no visible lag.
- **Data:** all glossary data lives in `/data` as JSON and is validated by Zod at build time.
- **Never invent Arabic translations or dialect meanings** in code or data. Only use data that exists in `/data`.
- **Every change:** run `npm run lint`, `npm test` and `npm run build` before committing.

## Layout

- `/data` – glossary JSON, validated by `scripts/validate-data.ts` before every build:
  - `domains.json` – domains with their group, in display order
  - `terms/<domainId>.json` – terms, filed under their first domain
  - `scripts/<domainId>.json` – scripted lines grouped into chunks
  - `dialect-names.json` – English and Arabic display names for the 10 dialect codes
  - `clusters.json` – groups of related term ids
  - `dialects/*.json` – dialect entries (must be verified and sourced; see `dialects/README.md`)
- `/src/components` – React components
- `/src/lib` – non-UI logic: `schema.ts` (Zod schemas), `validate.ts` (data rules), `data/load.ts` (typed getters)
- `/scripts` – build-time scripts (e.g. data validation)
- `/tests` – unit tests (Vitest) and `/tests/e2e` (Playwright)
