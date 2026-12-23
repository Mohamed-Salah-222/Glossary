# Dialect entries

Each file in this folder holds a JSON array of dialect entries (`DialectEntry` in
`src/lib/schema.ts`).

Every entry must be **verified** and **sourced**:

- `verified: true` only after a qualified speaker of that dialect has confirmed the meaning.
- `source` must say where the entry comes from (a named reference or reviewer), so it can be checked.

Never invent dialect words or meanings. If an entry cannot be verified and sourced, leave it out.
