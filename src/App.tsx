import { PrivacyNote } from './components/PrivacyNote.tsx';

export default function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 p-8 font-sans text-slate-900">
      <h1 className="text-4xl font-semibold">Interpreter Glossary</h1>
      <PrivacyNote />
    </main>
  );
}
