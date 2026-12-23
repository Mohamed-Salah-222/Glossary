import { useId } from 'react';
import type { Output } from '../lib/settings.ts';

const CHOICES: { value: Output; label: string }[] = [
  { value: 'eg', label: 'Egyptian' },
  { value: 'msa', label: 'MSA' },
];

export function OutputPicker({
  value,
  onChange,
}: {
  value: Output;
  onChange: (value: Output) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="control-label">Output</legend>
      <div className="segmented">
        {CHOICES.map((c) => (
          <label key={c.value}>
            <input
              type="radio"
              name={name}
              value={c.value}
              checked={value === c.value}
              onChange={() => onChange(c.value)}
              className="sr-only"
            />
            <span>{c.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
