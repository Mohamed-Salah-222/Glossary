import { clamp } from '../lib/storage.ts';
import { FONT } from '../lib/settings.ts';

export function FontSizeControls({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const step = (dir: 1 | -1) => onChange(clamp(value + dir * FONT.step, FONT.min, FONT.max));
  return (
    <div role="group" aria-label="Text size">
      <span className="control-label" aria-hidden="true">
        Text size
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="control px-3"
          aria-label="Smaller text"
          disabled={value <= FONT.min}
          onClick={() => step(-1)}
        >
          A-
        </button>
        <output className="w-12 text-center tabular-nums" aria-label="Text size in pixels">
          {value}px
        </output>
        <button
          type="button"
          className="control px-3"
          aria-label="Larger text"
          disabled={value >= FONT.max}
          onClick={() => step(1)}
        >
          A+
        </button>
      </div>
    </div>
  );
}
