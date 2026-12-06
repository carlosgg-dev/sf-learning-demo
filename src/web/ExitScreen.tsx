import {
  useEffect,
  useReducer,
  useRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { formatEuros } from './euros.ts';
import { exitScreen, initialExitState, type ExitState, type FieldError } from './exit-screen.ts';
import { chargeExit, lookUpFee, type Fee } from './exits-api.ts';
import { MessageArea } from './MessageArea.tsx';
import { PlateField } from './PlateField.tsx';

export function ExitScreen() {
  const { state, refs, onTyped, lookUp, changeLostTicket, chargeShownFee } = useExitScreen();

  return (
    <main className="screen">
      <h1 className="screen__title">Salida de vehículos</h1>
      <ExitMessage message={state.message} />
      <form onSubmit={(event) => void lookUp(event)} noValidate>
        <PlateField
          value={state.typed}
          error={fieldErrorText(state.fieldError)}
          onChange={onTyped}
          input={refs.field}
        />
        <button className="secondary-button" type="submit" aria-disabled={state.busy !== undefined}>
          {state.busy?.kind === 'looking_up' ? 'Buscando…' : 'Buscar'}
        </button>
      </form>
      {state.fee && (
        <ChargePanel
          fee={state.fee}
          busy={state.busy}
          refs={refs}
          onLostTicket={(fee, lost) => void changeLostTicket(fee, lost)}
          onCharge={(fee) => void chargeShownFee(fee)}
        />
      )}
    </main>
  );
}

function useExitScreen() {
  const [state, dispatch] = useReducer(exitScreen, initialExitState);
  const field = useRef<HTMLInputElement>(null);
  const charge = useRef<HTMLButtonElement>(null);
  const lostTicket = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const targets = { field, charge, lost_ticket: lostTicket };
    targets[state.focus.target].current?.focus();
  }, [state.focus]);

  async function lookUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.busy) {
      return;
    }
    dispatch({ type: 'look_up_started' });
    dispatch({
      type: 'looked_up',
      typed: state.typed,
      outcome: await lookUpFee(state.typed, false),
    });
  }

  async function changeLostTicket(fee: Fee, lost: boolean) {
    dispatch({ type: 'recalculation_started', lostTicket: lost });
    dispatch({ type: 'recalculated', outcome: await lookUpFee(fee.plate, lost) });
  }

  async function chargeShownFee(fee: Fee) {
    dispatch({ type: 'charge_started' });
    dispatch({ type: 'charged', outcome: await chargeExit(fee) });
  }

  return {
    state,
    refs: { field, charge, lostTicket },
    onTyped: (text: string) => {
      dispatch({ type: 'typed', text });
    },
    lookUp,
    changeLostTicket,
    chargeShownFee,
  };
}

function fieldErrorText(error: FieldError | undefined): string | undefined {
  if (error?.kind === 'invalid_plate') {
    return 'La matrícula no es válida. Usa de 2 a 10 letras o números.';
  }
  return error && `${error.plate} no está dentro.`;
}

function ExitMessage({ message }: { readonly message: ExitState['message'] }) {
  if (message?.kind === 'charged') {
    return (
      <MessageArea
        success={
          <>
            <strong>Salida cobrada.</strong> {message.plate}, {formatEuros(message.amountCents)}.
          </>
        }
      />
    );
  }
  if (message?.kind === 'fee_changed') {
    return (
      <MessageArea
        error={
          <>
            <strong>No se ha cobrado: el importe ha cambiado.</strong> Ahora son{' '}
            {formatEuros(message.amountCents)}. Díselo al conductor y vuelve a cobrar.
          </>
        }
      />
    );
  }
  if (message?.kind === 'look_up_failed') {
    return <FailureMessage what="buscar la matrícula" />;
  }
  return message ? <FailureMessage what="cobrar la salida" /> : <MessageArea />;
}

function FailureMessage({ what }: { readonly what: string }) {
  return (
    <MessageArea
      error={
        <>
          <strong>No se ha podido {what}.</strong> Inténtalo de nuevo.
        </>
      }
    />
  );
}

interface ChargePanelProps {
  readonly fee: Fee;
  readonly busy: ExitState['busy'];
  readonly refs: {
    readonly charge: RefObject<HTMLButtonElement | null>;
    readonly lostTicket: RefObject<HTMLInputElement | null>;
  };
  readonly onLostTicket: (fee: Fee, lost: boolean) => void;
  readonly onCharge: (fee: Fee) => void;
}

function ChargePanel({ fee, busy, refs, onLostTicket, onCharge }: ChargePanelProps) {
  const recalculating = busy?.kind === 'recalculating';
  return (
    <section className="charge-panel" aria-label={`Cobro de ${fee.plate}`}>
      <PanelItem label="Matrícula">
        <strong className="charge-panel__plate">{fee.plate}</strong>
      </PanelItem>
      <PanelItem label="Entrada">{fee.entry}</PanelItem>
      <PanelItem label="Total a cobrar">
        <span
          className={recalculating ? 'charge-panel__loading' : 'charge-panel__amount'}
          aria-live="polite"
        >
          {recalculating ? 'Cargando…' : formatEuros(fee.amountCents)}
        </span>
      </PanelItem>
      <label className="checkbox">
        <input
          ref={refs.lostTicket}
          className="checkbox__box"
          type="checkbox"
          checked={recalculating ? busy.lostTicket : fee.lostTicket}
          aria-disabled={busy !== undefined}
          onChange={(event) => busy === undefined && onLostTicket(fee, event.target.checked)}
        />
        Ticket perdido
      </label>
      <button
        ref={refs.charge}
        className="main-button"
        type="button"
        aria-disabled={busy !== undefined}
        onClick={() => busy === undefined && onCharge(fee)}
      >
        {busy?.kind === 'charging' ? 'Cobrando…' : 'Cobrar salida'}
      </button>
    </section>
  );
}

function PanelItem({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="charge-panel__item">
      <span className="charge-panel__label">{label}</span>
      <span className="charge-panel__value">{children}</span>
    </div>
  );
}
