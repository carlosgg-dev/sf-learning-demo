import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageArea } from './MessageArea.tsx';
import { PlateField } from './PlateField.tsx';
import { registerEntry, type EntryOutcome } from './register-entry.ts';

export function EntryScreen() {
  const [typed, setTyped] = useState('');
  const [outcome, setOutcome] = useState<EntryOutcome>();
  const [sending, setSending] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    field.current?.focus();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) {
      return;
    }
    setSending(true);
    const answer = await registerEntry(typed);
    setOutcome(answer);
    if (answer.kind === 'registered') {
      setTyped('');
    }
    setSending(false);
    field.current?.focus();
  }

  return (
    <main className="screen">
      <h1 className="screen__title">Entrada de vehículos</h1>
      <EntryMessage outcome={outcome} />
      <form onSubmit={(event) => void submit(event)} noValidate>
        <PlateField value={typed} error={fieldError(outcome)} onChange={setTyped} input={field} />
        <button className="main-button" type="submit" aria-disabled={sending}>
          {sending ? 'Registrando…' : 'Registrar entrada'}
        </button>
      </form>
    </main>
  );
}

function EntryMessage({ outcome }: { readonly outcome: EntryOutcome | undefined }) {
  return (
    <MessageArea
      success={
        outcome?.kind === 'registered' && (
          <>
            <strong>Entrada registrada.</strong> {outcome.plate} a las {outcome.time}.
          </>
        )
      }
      error={
        outcome?.kind === 'failed' && (
          <>
            <strong>No se ha podido registrar la entrada.</strong> Inténtalo de nuevo.
          </>
        )
      }
    />
  );
}

function fieldError(outcome: EntryOutcome | undefined): string | undefined {
  if (outcome?.kind === 'invalid_plate') {
    return 'La matrícula no es válida. Usa de 2 a 10 letras o números.';
  }
  if (outcome?.kind === 'already_inside') {
    return `${outcome.plate} ya está dentro.`;
  }
  return undefined;
}
