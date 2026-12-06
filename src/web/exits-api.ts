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

interface ChargedAnswer {
  readonly plate: string;
  readonly amountCents: number;
}

/** The errors the server names; any other error, or none, reads as a failure. */
type ErrorAnswer =
  | { readonly error: 'not_inside'; readonly plate: string }
  | { readonly error: 'fee_changed'; readonly fee: FeeAnswer }
  | { readonly error: 'invalid_plate' | 'invalid_amount' };

type Answer<Success> =
  | { readonly ok: true; readonly body: Success }
  | { readonly ok: false; readonly body: ErrorAnswer };

/** Looks up the fee of the plate as typed; the server normalizes and checks it. */
export function lookUpFee(typed: string, lostTicket: boolean): Promise<LookUpOutcome> {
  const query = new URLSearchParams({ plate: typed, lostTicket: String(lostTicket) });
  return send<FeeAnswer, LookUpOutcome>(`/api/exits/fee?${query}`, undefined, (answer) => {
    if (answer.ok) {
      return { kind: 'fee', fee: readFee(answer.body) };
    }
    return answer.body.error === 'invalid_plate'
      ? { kind: 'invalid_plate' }
      : notInsideOr(answer.body);
  });
}

/** Charges the exit of the fee shown, which the server only stores while it is still the fee. */
export function chargeExit({ plate, lostTicket, amountCents }: Fee): Promise<ChargeOutcome> {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plate, lostTicket, amountCents }),
  };
  return send<ChargedAnswer, ChargeOutcome>('/api/exits', init, (answer) => {
    if (answer.ok) {
      return { kind: 'charged', plate: answer.body.plate, amountCents: answer.body.amountCents };
    }
    return answer.body.error === 'fee_changed'
      ? { kind: 'fee_changed', fee: readFee(answer.body.fee) }
      : notInsideOr(answer.body);
  });
}

async function send<Success, Outcome>(
  url: string,
  init: RequestInit | undefined,
  read: (answer: Answer<Success>) => Outcome,
): Promise<Outcome | Failed> {
  try {
    const response = await fetch(url, init);
    return read({ ok: response.ok, body: await response.json() });
  } catch {
    return { kind: 'failed' };
  }
}

function notInsideOr(answer: ErrorAnswer): NotInside | Failed {
  return answer.error === 'not_inside'
    ? { kind: 'not_inside', plate: answer.plate }
    : { kind: 'failed' };
}

function readFee({ plate, enteredAt, lostTicket, amountCents }: FeeAnswer): Fee {
  const { date, time } = readLocalDateTime(enteredAt);
  return { plate, entry: `${date} ${time}`, lostTicket, amountCents };
}
