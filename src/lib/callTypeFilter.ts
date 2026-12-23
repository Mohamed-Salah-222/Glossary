const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * Filters call types for the picker. Every query word must be the start of a word in
 * the label or id ("uro" -> "Urology & kidney", "ear" -> "ENT (ear, nose, throat)").
 * If nothing matches that way, falls back to a plain substring match.
 * Keeps the input order, so the first result is what Enter selects.
 */
export function filterDomains<T extends { id: string; label: string }>(
  domains: readonly T[],
  query: string,
): readonly T[] {
  const q = words(query);
  if (q.length === 0) return domains;

  const prefix = domains.filter((d) => {
    const w = words(`${d.label} ${d.id}`);
    return q.every((part) => w.some((word) => word.startsWith(part)));
  });
  if (prefix.length) return prefix;

  const needle = query.trim().toLowerCase();
  return domains.filter((d) => d.label.toLowerCase().includes(needle) || d.id.includes(needle));
}
