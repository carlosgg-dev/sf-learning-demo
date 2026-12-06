import { readLocalDateTime } from './local-date-time.ts';

/** The fee of a plate as the charge panel shows it. */
export interface Fee {
  readonly plate: string;
  /** DD/MM/AAAA HH:MM, local time of the car park. */
  readonly entry: string;
  readonly lostTicket: boolean;
  readonly amountCents: number;
}

export type NotInside = { readonly kind: 'not_inside'; readonly plate: string };
type Failed = { readonly kind: 'failed' };

export type LookUpOutcome =
  | { readonly kind: 'fee'; readonly fee: Fee }
  | { readonly kind: 'invalid_plate' }
  | NotInside
  | Failed;

export type ChargeOutcome =
  | { readonly kind: 'charged'; readonly plate: string; readonly amountCents: number }
  | { readonly kind: 'fee_changed'; readonly fee: Fee }
  | NotInside
  | Failed;

interface FeeAnswer {
  readonly plate: string;
  readonly enteredAt: string;
  readonly lostTicket: boolean;
  readonly amountCents: number;
}

interface ErrorAnswer {
  readonly error?: string;
  readonly plate: string;
  readonly fee: FeeAnswer;
}

type Answer = FeeAnswer & ErrorAnswer;

/** Looks up the fee of the plate as typed; the server normalizes and checks it. */
export function lookUpFee(typed: string, lostTicket: boolean): Promise<LookUpOutcome> {
  const query = new URLSearchParams({ plate: typed, lostTicket: String(lostTicket) });
  return send(`/api/exits/fee?${query}`, undefined, (found, answer) => {
    if (found) {
      return { kind: 'fee', fee: readFee(answer) };
    }
    return answer.error === 'invalid_plate' ? { kind: 'invalid_plate' } : notInsideOr(answer);
  });
}

/** Charges the exit of the fee shown, which the server only stores while it is still the fee. */
export function chargeExit({ plate, lostTicket, amountCents }: Fee): Promise<ChargeOutcome> {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plate, lostTicket, amountCents }),
  };
  return send('/api/exits', init, (charged, answer) => {
    if (charged) {
      return { kind: 'charged', plate: answer.plate, amountCents: answer.amountCents };
    }
    return answer.error === 'fee_changed'
      ? { kind: 'fee_changed', fee: readFee(answer.fee) }
      : notInsideOr(answer);
  });
}

async function send<Outcome>(
  url: string,
  init: RequestInit | undefined,
  read: (ok: boolean, answer: Answer) => Outcome,
): Promise<Outcome | Failed> {
  try {
    const response = await fetch(url, init);
    return read(response.ok, await response.json());
  } catch {
    return { kind: 'failed' };
  }
}

function notInsideOr({ error, plate }: ErrorAnswer): NotInside | Failed {
  return error === 'not_inside' ? { kind: 'not_inside', plate } : { kind: 'failed' };
}

function readFee({ plate, enteredAt, lostTicket, amountCents }: FeeAnswer): Fee {
  const { date, time } = readLocalDateTime(enteredAt);
  return { plate, entry: `${date} ${time}`, lostTicket, amountCents };
}
