import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { filterDomains } from '../lib/callTypeFilter.ts';
import type { Domain, DomainGroup } from '../lib/schema.ts';

interface Props {
  groups: readonly { group: DomainGroup; domains: readonly Domain[] }[];
  value: string;
  onChange: (domainId: string) => void;
}

/**
 * Searchable call-type combobox. Alt+D focuses it from anywhere (by physical key, so it
 * also works with an Arabic keyboard layout). Typing filters; Enter picks the first match.
 */
export function CallTypePicker({ groups, value, onChange }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const all = useMemo(() => groups.flatMap((g) => g.domains), [groups]);
  const matches = useMemo(() => filterDomains(all, query), [all, query]);
  const indexOf = useMemo(() => new Map(matches.map((d, i) => [d.id, i])), [matches]);
  const selected = all.find((d) => d.id === value);
  const optionId = (domainId: string) => `${id}-opt-${domainId}`;
  const activeDomain = open ? matches[active] : undefined;

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyD') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (activeDomain) {
      document.getElementById(optionId(activeDomain.id))?.scrollIntoView?.({ block: 'nearest' });
    }
    // optionId only depends on the stable useId value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDomain]);

  const close = () => {
    setOpen(false);
    setQuery('');
    setActive(0);
  };

  const choose = (domain: Domain) => {
    onChange(domain.id);
    close();
    inputRef.current?.blur();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setOpen(true);
        setActive((i) => Math.min(i + 1, matches.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case 'Enter': {
        e.preventDefault();
        const pick = matches[active] ?? matches[0];
        if (pick) choose(pick);
        break;
      }
      case 'Escape':
        e.preventDefault();
        close();
        inputRef.current?.blur();
        break;
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="control-label">
        Call type <kbd className="kbd">Alt+D</kbd>
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={activeDomain ? optionId(activeDomain.id) : undefined}
        autoComplete="off"
        spellCheck={false}
        className="control w-72"
        placeholder={selected?.label ?? 'Choose a call type'}
        value={open ? query : (selected?.label ?? '')}
        onFocus={() => {
          setOpen(true);
          setQuery('');
          setActive(0);
        }}
        onBlur={close}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Call types"
          className="popup absolute top-full left-0 z-30 mt-1 max-h-[70vh] w-80 overflow-y-auto"
        >
          {matches.length === 0 && <p className="px-3 py-2 muted">No call type matches</p>}
          {groups.map((g) => {
            const shown = g.domains.filter((d) => indexOf.has(d.id));
            if (shown.length === 0) return null;
            const groupId = `${id}-group-${g.group.replace(/\W+/g, '-')}`;
            return (
              <div key={g.group} role="group" aria-labelledby={groupId}>
                <div id={groupId} className="popup-group">
                  {g.group}
                </div>
                {shown.map((d) => (
                  <div
                    key={d.id}
                    id={optionId(d.id)}
                    role="option"
                    aria-selected={d.id === activeDomain?.id}
                    data-current={d.id === value || undefined}
                    className="popup-option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(d);
                    }}
                    onMouseMove={() => setActive(indexOf.get(d.id) ?? 0)}
                  >
                    {d.label}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
