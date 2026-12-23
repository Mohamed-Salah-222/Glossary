import type { DialectName, Domain, DomainGroup } from '../lib/schema.ts';
import type { Output, PatientDialect } from '../lib/settings.ts';
import { CallTypePicker } from './CallTypePicker.tsx';
import { DialectPicker } from './DialectPicker.tsx';
import { FontSizeControls } from './FontSizeControls.tsx';
import { OutputPicker } from './OutputPicker.tsx';

interface Props {
  groups: readonly { group: DomainGroup; domains: readonly Domain[] }[];
  dialectNames: readonly DialectName[];
  callType: string;
  onCallType: (id: string) => void;
  dialect: PatientDialect;
  onDialect: (d: PatientDialect) => void;
  output: Output;
  onOutput: (o: Output) => void;
  fontSize: number;
  onFontSize: (px: number) => void;
}

export function TopBar(p: Props) {
  return (
    <header className="topbar">
      <h1 className="me-2 self-center text-lg font-semibold">Interpreter Glossary</h1>
      <CallTypePicker groups={p.groups} value={p.callType} onChange={p.onCallType} />
      <DialectPicker names={p.dialectNames} value={p.dialect} onChange={p.onDialect} />
      <OutputPicker value={p.output} onChange={p.onOutput} />
      <div className="ms-auto">
        <FontSizeControls value={p.fontSize} onChange={p.onFontSize} />
      </div>
    </header>
  );
}
