import { useCallback, useState } from 'react';

const PREFIX = 'ig:';

/** Turns a stored JSON value into a valid setting, or undefined to use the fallback. */
export type Parser<T> = (value: unknown) => T | undefined;

export function readStored<T>(key: string, parse: Parser<T>, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return parse(JSON.parse(raw)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the app keeps working, the choice just isn't remembered.
  }
}

/** useState that is read from and written to localStorage. Invalid stored values are ignored. */
export function usePersistentState<T>(key: string, fallback: T, parse: Parser<T>) {
  const [value, setValue] = useState(() => readStored(key, parse, fallback));
  const set = useCallback(
    (next: T) => {
      setValue(next);
      writeStored(key, next);
    },
    [key],
  );
  return [value, set] as const;
}

export const oneOf =
  <T extends string>(options: readonly T[]): Parser<T> =>
  (v) =>
    options.includes(v as T) ? (v as T) : undefined;

export const numberIn =
  (min: number, max: number): Parser<number> =>
  (v) =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : undefined;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
