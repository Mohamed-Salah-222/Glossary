import { memo, useCallback, useState, type KeyboardEvent } from 'react';
import type { Domain, ScriptChunk, Term } from '../lib/schema.ts';
import type { Output } from '../lib/settings.ts';

interface Props {
  domain: Domain;
  terms: readonly Term[];
  scripts: readonly ScriptChunk[];
  output: Output;
}

/** A term or a script line: the fields a row needs. */
interface RowItem {
  id: string;
  en: string;
  ar_eg: string;
  ar_msa?: string | undefined;
  note?: string | undefined;
  reviewed: boolean;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The left pane: script sections (if any), then the term list.
 * Rows use `content-visibility: auto`, so only rows near the viewport are laid out and
 * painted; that keeps 500+ row lists smooth without a virtualization library.
 */
export const TermPane = memo(function TermPane({ domain, terms, scripts, output }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const toggle = useCallback((id: string) => setSelected((s) => (s === id ? null : id)), []);

  const lineCount = scripts.reduce((n, c) => n + c.lines.length, 0);
  const summary = [
    domain.label,
    scripts.length ? `${plural(scripts.length, 'script section')} (${lineCount} lines)` : null,
    plural(terms.length, 'term'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div>
      <div className="pane-header">
        <p className="font-semibold" data-testid="term-count">
          {summary}
        </p>
      </div>

      {scripts.map((chunk) => (
        <details key={chunk.id} open className="script-section">
          <summary>
            <span className="font-semibold">{chunk.title}</span>{' '}
            <span className="muted text-sm">({plural(chunk.lines.length, 'line')})</span>
          </summary>
          <div role="list">
            {chunk.lines.map((line) => (
              <TermRow
                key={line.id}
                item={line}
                output={output}
                selected={selected === line.id}
                onToggle={toggle}
              />
            ))}
          </div>
        </details>
      ))}

      {terms.length > 0 && (
        <>
          <div className="term-columns" aria-hidden="true">
            <span>English</span>
            <span className="text-end">Arabic ({output === 'msa' ? 'MSA' : 'Egyptian'})</span>
          </div>
          <div role="list" aria-label={`${domain.label} terms`}>
            {terms.map((term) => (
              <TermRow
                key={term.id}
                item={term}
                output={output}
                selected={selected === term.id}
                onToggle={toggle}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
});

const TermRow = memo(function TermRow({
  item,
  output,
  selected,
  onToggle,
}: {
  item: RowItem;
  output: Output;
  selected: boolean;
  onToggle: (id: string) => void;
}) {
  const onClick = () => {
    // Don't toggle when the click ends a text selection (e.g. copying a term).
    if (window.getSelection?.()?.toString()) return;
    onToggle(item.id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle(item.id);
    }
  };

  return (
    <div role="listitem" className="term-row-wrap">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        className="term-row"
        data-term-id={item.id}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <div lang="en">
          <span className="term-en">{item.en}</span>
          {!item.reviewed && (
            <span
              className="unreviewed-dot"
              role="img"
              title="Not reviewed yet"
              aria-label="Not reviewed yet"
            />
          )}
          {item.note && (
            <p className={item.note.startsWith('FIX') ? 'term-note term-note-fix' : 'term-note'}>
              {item.note}
            </p>
          )}
        </div>
        <div dir="rtl" lang="ar" className="term-ar">
          <ArabicText eg={item.ar_eg} msa={item.ar_msa} output={output} />
        </div>
      </div>
    </div>
  );
});

/** Shows MSA when chosen and available; otherwise Egyptian, labelled so it isn't mistaken for MSA. */
function ArabicText({ eg, msa, output }: { eg: string; msa?: string | undefined; output: Output }) {
  if (output === 'eg') return <>{eg}</>;
  if (msa) return <>{msa}</>;
  return (
    <>
      {eg}{' '}
      <span
        dir="ltr"
        lang="en"
        className="fallback-badge"
        title="No MSA version yet. Showing Egyptian."
      >
        EG
      </span>
    </>
  );
}
