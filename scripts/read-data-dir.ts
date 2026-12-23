import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RawData } from '../src/lib/validate.ts';

/** Reads a /data-style folder from disk into the shape validateData() expects. */
export function readDataDir(dir: string): RawData {
  const readJson = (path: string): unknown => {
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch (err) {
      throw new Error(`Cannot read ${path}: ${(err as Error).message}`, { cause: err });
    }
  };

  const readFolder = (sub: string): Record<string, unknown> => {
    const folder = join(dir, sub);
    if (!existsSync(folder)) return {};
    return Object.fromEntries(
      readdirSync(folder)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => [f.slice(0, -'.json'.length), readJson(join(folder, f))]),
    );
  };

  const clustersPath = join(dir, 'clusters.json');
  return {
    domains: readJson(join(dir, 'domains.json')),
    termFiles: readFolder('terms'),
    scriptFiles: readFolder('scripts'),
    clusters: existsSync(clustersPath) ? readJson(clustersPath) : [],
    dialectFiles: readFolder('dialects'),
    dialectNames: readJson(join(dir, 'dialect-names.json')),
  };
}
