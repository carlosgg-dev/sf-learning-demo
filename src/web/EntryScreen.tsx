import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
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
    <main className="entry-screen">
      <h1 className="entry-screen__title">Entrada de vehículos</h1>
      <MessageArea outcome={outcome} />
      <form onSubmit={(event) => void submit(event)} noValidate>
        <PlateField value={typed} error={fieldError(outcome)} onChange={setTyped} input={field} />
        <button className="main-button" type="submit" aria-disabled={sending}>
          {sending ? 'Registrando…' : 'Registrar entrada'}
        </button>
      </form>
    </main>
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

// Both live regions stay in the page so a screen reader announces what appears in them.
// <output> is the status region; it holds phrasing content only, hence the span.
function MessageArea({ outcome }: { readonly outcome: EntryOutcome | undefined }) {
  return (
    <>
      <output className="message-area">
        {outcome?.kind === 'registered' && (
          <span className="message message--success">
            <strong>Entrada registrada.</strong> {outcome.plate} a las {outcome.time}.
          </span>
        )}
      </output>
      <div role="alert">
        {outcome?.kind === 'failed' && (
          <p className="message message--error">
            <strong>No se ha podido registrar la entrada.</strong> Inténtalo de nuevo.
          </p>
        )}
      </div>
    </>
  );
}

interface PlateFieldProps {
  readonly value: string;
  readonly error: string | undefined;
  readonly onChange: (value: string) => void;
  readonly input: RefObject<HTMLInputElement | null>;
}

function PlateField({ value, error, onChange, input }: PlateFieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="plate">
        Matrícula
      </label>
      <input
        ref={input}
        id="plate"
        className="field__input"
        type="text"
        value={value}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={error !== undefined}
        aria-describedby={error && 'plate-error'}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {error && (
        <p id="plate-error" className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}
