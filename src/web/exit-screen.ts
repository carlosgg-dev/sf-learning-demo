import type { ChargeOutcome, Fee, LookUpOutcome, NotInside } from './exits-api.ts';

export type FieldError = { readonly kind: 'invalid_plate' } | NotInside;

export type Message =
  | { readonly kind: 'charged'; readonly plate: string; readonly amountCents: number }
  | { readonly kind: 'fee_changed'; readonly amountCents: number }
  | { readonly kind: 'look_up_failed' }
  | { readonly kind: 'charge_failed' };

export type Busy =
  | { readonly kind: 'looking_up' }
  | { readonly kind: 'recalculating'; readonly lostTicket: boolean }
  | { readonly kind: 'charging' };

export type FocusTarget = 'field' | 'charge' | 'lost_ticket';

export interface ExitState {
  readonly typed: string;
  readonly busy: Busy | undefined;
  readonly fieldError: FieldError | undefined;
  readonly message: Message | undefined;
  /** The fee the charge panel shows; the panel is there only while there is one. */
  readonly fee: Fee | undefined;
  /** A new object each time the focus must move, so the screen moves it once. */
  readonly focus: { readonly target: FocusTarget };
}

export type ExitAction =
  | { readonly type: 'typed'; readonly text: string }
  | { readonly type: 'look_up_started' }
  | { readonly type: 'looked_up'; readonly typed: string; readonly outcome: LookUpOutcome }
  | { readonly type: 'recalculation_started'; readonly lostTicket: boolean }
  | { readonly type: 'recalculated'; readonly outcome: LookUpOutcome }
  | { readonly type: 'charge_started' }
  | { readonly type: 'charged'; readonly outcome: ChargeOutcome };

export const initialExitState: ExitState = {
  typed: '',
  busy: undefined,
  fieldError: undefined,
  message: undefined,
  fee: undefined,
  focus: { target: 'field' },
};

/** The states of the exit screen, as the interface note of issue 2 describes them. */
export function exitScreen(state: ExitState, action: ExitAction): ExitState {
  if (action.type === 'typed') {
    // The fee belongs to the plate looked up: a changed field must never charge it.
    return { ...state, typed: action.text, fee: undefined };
  }
  if (action.type === 'look_up_started') {
    return { ...state, busy: { kind: 'looking_up' } };
  }
  if (action.type === 'looked_up') {
    return lookedUp(state, action.typed, action.outcome);
  }
  if (action.type === 'recalculation_started') {
    return { ...state, busy: { kind: 'recalculating', lostTicket: action.lostTicket } };
  }
  if (action.type === 'recalculated') {
    return recalculated({ ...state, busy: undefined }, action.outcome);
  }
  if (action.type === 'charge_started') {
    return { ...state, busy: { kind: 'charging' } };
  }
  return charged({ ...state, busy: undefined }, action.outcome);
}

function focusOn(target: FocusTarget) {
  return { target };
}

function lookedUp(state: ExitState, typed: string, outcome: LookUpOutcome): ExitState {
  // An answer for a text no longer in the field is dropped.
  return state.typed === typed
    ? { ...state, ...answered(outcome), busy: undefined }
    : { ...state, busy: undefined };
}

function answered(outcome: LookUpOutcome) {
  const cleared = { fee: undefined, fieldError: undefined, message: undefined };
  if (outcome.kind === 'fee') {
    return { ...cleared, fee: outcome.fee, focus: focusOn('charge') };
  }
  if (outcome.kind === 'failed') {
    return { ...cleared, message: { kind: 'look_up_failed' } as const, focus: focusOn('field') };
  }
  return { ...cleared, fieldError: outcome, focus: focusOn('field') };
}

function recalculated(state: ExitState, outcome: LookUpOutcome): ExitState {
  if (!state.fee) {
    return state;
  }
  if (outcome.kind === 'fee') {
    return { ...state, ...answered(outcome), focus: focusOn('lost_ticket') };
  }
  if (outcome.kind === 'not_inside') {
    return { ...state, ...answered(outcome) };
  }
  // A failure: the plate looked up again is the one the server gave, so it is never invalid.
  return chargeFailed(state);
}

function charged(state: ExitState, outcome: ChargeOutcome): ExitState {
  if (outcome.kind === 'charged') {
    return {
      ...state,
      typed: '',
      fee: undefined,
      fieldError: undefined,
      message: outcome,
      focus: focusOn('field'),
    };
  }
  if (outcome.kind === 'fee_changed') {
    return {
      ...state,
      fee: state.fee && outcome.fee,
      message: { kind: 'fee_changed', amountCents: outcome.fee.amountCents },
      focus: focusOn('charge'),
    };
  }
  if (outcome.kind === 'not_inside') {
    return { ...state, ...answered(outcome) };
  }
  return chargeFailed(state);
}

function chargeFailed(state: ExitState): ExitState {
  return { ...state, message: { kind: 'charge_failed' }, focus: focusOn('charge') };
}
