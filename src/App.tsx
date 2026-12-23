import type { CSSProperties } from 'react';
import { DialectPanel } from './components/DialectPanel.tsx';
import { SplitPane } from './components/SplitPane.tsx';
import { TermPane } from './components/TermPane.tsx';
import { TopBar } from './components/TopBar.tsx';
import {
  getDialectNames,
  getDomains,
  getDomainsByGroup,
  getScripts,
  getTerms,
} from './lib/data/load.ts';
import { FONT, KEYS, OUTPUTS, PATIENT_DIALECTS } from './lib/settings.ts';
import { numberIn, oneOf, usePersistentState } from './lib/storage.ts';

const domains = getDomains();
const domainIds = domains.map((d) => d.id);
const DEFAULT_CALL_TYPE = domainIds[0] ?? '';

export default function App() {
  const [callType, setCallType] = usePersistentState(
    KEYS.callType,
    DEFAULT_CALL_TYPE,
    oneOf(domainIds),
  );
  const [dialect, setDialect] = usePersistentState(
    KEYS.dialect,
    'unknown',
    oneOf(PATIENT_DIALECTS),
  );
  const [output, setOutput] = usePersistentState(KEYS.output, 'eg', oneOf(OUTPUTS));
  const [fontSize, setFontSize] = usePersistentState(
    KEYS.fontSize,
    FONT.default,
    numberIn(FONT.min, FONT.max),
  );

  const domain = domains.find((d) => d.id === callType);

  return (
    <div
      className="flex min-h-dvh flex-col min-[900px]:h-dvh"
      style={{ '--term-size': `${fontSize}px` } as CSSProperties}
    >
      <TopBar
        groups={getDomainsByGroup()}
        dialectNames={getDialectNames()}
        callType={callType}
        onCallType={setCallType}
        dialect={dialect}
        onDialect={setDialect}
        output={output}
        onOutput={setOutput}
        fontSize={fontSize}
        onFontSize={setFontSize}
      />
      <main className="min-h-0 flex-1">
        <SplitPane
          left={
            domain && (
              <TermPane
                key={domain.id}
                domain={domain}
                terms={getTerms(domain.id)}
                scripts={getScripts(domain.id)}
                output={output}
              />
            )
          }
          right={<DialectPanel />}
        />
      </main>
      <footer className="footer">Works offline. Stores and sends no patient data.</footer>
    </div>
  );
}
