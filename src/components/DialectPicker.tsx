import { useMemo } from 'react';
import type { DialectName } from '../lib/schema.ts';
import type { PatientDialect } from '../lib/settings.ts';
import { ListboxSelect, type SelectOption } from './ListboxSelect.tsx';

interface Props {
  names: readonly DialectName[];
  value: PatientDialect;
  onChange: (value: PatientDialect) => void;
}

export function DialectPicker({ names, value, onChange }: Props) {
  const options = useMemo<SelectOption<PatientDialect>[]>(
    () => [
      { value: 'unknown', content: 'Unknown' },
      ...names.map((n) => ({
        value: n.code,
        content: (
          <>
            {n.en}{' '}
            <span dir="rtl" lang="ar" className="ms-1">
              {n.ar}
            </span>
          </>
        ),
      })),
    ],
    [names],
  );
  return (
    <ListboxSelect
      label="Patient dialect"
      options={options}
      value={value}
      onChange={onChange}
      className="w-52"
    />
  );
}
