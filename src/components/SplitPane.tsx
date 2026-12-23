import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { KEYS, SPLIT } from '../lib/settings.ts';
import { clamp, numberIn, readStored, writeStored } from '../lib/storage.ts';

const parseSplit = numberIn(SPLIT.min, SPLIT.max);

/**
 * Left/right panes with a draggable divider (mouse, touch or arrow keys). The width is
 * remembered. Under 900px wide the panes stack and the divider is hidden.
 * Owns its own state so dragging doesn't re-render the panes.
 */
export function SplitPane({ left, right }: { left: ReactNode; right: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(() => readStored(KEYS.split, parseSplit, SPLIT.default));
  const [dragging, setDragging] = useState(false);

  const commit = (value: number) => {
    const next = clamp(Math.round(value * 10) / 10, SPLIT.min, SPLIT.max);
    setSplit(next);
    writeStored(KEYS.split, next);
  };

  const fromPointer = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return split;
    return clamp(((clientX - rect.left) / rect.width) * 100, SPLIT.min, SPLIT.max);
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col min-[900px]:grid min-[900px]:h-full min-[900px]:grid-cols-[minmax(0,var(--split))_auto_minmax(0,1fr)]"
      style={{ '--split': `${split}%` } as CSSProperties}
      data-dragging={dragging || undefined}
    >
      <section aria-label="Terms" className="pane min-[900px]:overflow-y-auto">
        {left}
      </section>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panes"
        aria-valuemin={SPLIT.min}
        aria-valuemax={SPLIT.max}
        aria-valuenow={Math.round(split)}
        tabIndex={0}
        className="divider hidden min-[900px]:block"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          if (dragging) setSplit(fromPointer(e.clientX));
        }}
        onPointerUp={(e) => {
          if (!dragging) return;
          setDragging(false);
          commit(fromPointer(e.clientX));
        }}
        onPointerCancel={() => {
          setDragging(false);
          commit(split);
        }}
        onDoubleClick={() => commit(SPLIT.default)}
        onKeyDown={(e) => {
          const delta = { ArrowLeft: -SPLIT.step, ArrowRight: SPLIT.step }[e.key];
          if (delta !== undefined) {
            e.preventDefault();
            commit(split + delta);
          } else if (e.key === 'Home') {
            e.preventDefault();
            commit(SPLIT.min);
          } else if (e.key === 'End') {
            e.preventDefault();
            commit(SPLIT.max);
          }
        }}
      />
      <aside aria-label="Dialect lookup" className="pane min-[900px]:overflow-y-auto">
        {right}
      </aside>
    </div>
  );
}
