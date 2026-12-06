import { describe, expect, it } from 'vitest';
import type { Fee } from './exits-api.ts';
import { exitScreen, initialExitState, type ExitAction, type ExitState } from './exit-screen.ts';

const fee: Fee = {
  plate: '1234ABC',
  entry: '05/12/2026 09:10',
  lostTicket: false,
  amountCents: 500,
};
const lostFee: Fee = { ...fee, lostTicket: true, amountCents: 3000 };

function run(...actions: ExitAction[]): ExitState {
  return actions.reduce(exitScreen, initialExitState);
}

const typed = (text: string): ExitAction => ({ type: 'typed', text });
const lookUpStarted: ExitAction = { type: 'look_up_started' };
const found: ExitAction = { type: 'looked_up', typed: '1234 abc', outcome: { kind: 'fee', fee } };
const recalculationStarted: ExitAction = { type: 'recalculation_started', lostTicket: true };
const chargeStarted: ExitAction = { type: 'charge_started' };

// A fee shown in the panel, ready to charge.
const feeFound = [typed('1234 abc'), lookUpStarted, found];
// The plate field shows an error.
const notInside: ExitAction = {
  type: 'looked_up',
  typed: '1234 abc',
  outcome: { kind: 'not_inside', plate: '1234ABC' },
};

describe('exitScreen', () => {
  it('starts with an empty field that has the focus', () => {
    expect(initialExitState).toEqual({
      typed: '',
      busy: undefined,
      fieldError: undefined,
      message: undefined,
      fee: undefined,
      focus: { target: 'field' },
    });
  });

  describe('looking up', () => {
    it('keeps the screen as it was while it waits for the answer', () => {
      const before = run(typed('1234 abc'));

      expect(exitScreen(before, lookUpStarted)).toEqual({
        ...before,
        busy: { kind: 'looking_up' },
      });
    });

    it('shows the fee found, empties the message area and moves the focus to the charge', () => {
      const charged: ExitAction = {
        type: 'charged',
        outcome: { kind: 'charged', plate: '0000AAA', amountCents: 250 },
      };
      const before = run(...feeFound, chargeStarted, charged, notInside, typed('1234 abc'));

      expect(run(...feeFound)).toEqual({
        typed: '1234 abc',
        busy: undefined,
        fieldError: undefined,
        message: undefined,
        fee,
        focus: { target: 'charge' },
      });
      expect(exitScreen(before, found)).toMatchObject({ fieldError: undefined, fee });
      expect(exitScreen(before, found).focus).not.toBe(before.focus);
    });

    it.each([
      [{ kind: 'invalid_plate' } as const],
      [{ kind: 'not_inside', plate: '0000ZZZ' } as const],
    ])('shows %j under the field, without panel nor message', (outcome) => {
      const charged: ExitAction = {
        type: 'charged',
        outcome: { kind: 'charged', plate: '1234ABC', amountCents: 500 },
      };
      const before = run(...feeFound, chargeStarted, charged, typed('0000 zzz'), lookUpStarted);

      const after = exitScreen(before, { type: 'looked_up', typed: '0000 zzz', outcome });

      expect(after).toEqual({
        typed: '0000 zzz',
        busy: undefined,
        fieldError: outcome,
        message: undefined,
        fee: undefined,
        focus: { target: 'field' },
      });
      expect(after.focus).not.toBe(before.focus);
    });

    it('shows a failure of the look-up in the message area and removes the panel', () => {
      const failed: ExitAction = {
        type: 'looked_up',
        typed: '1234 abc',
        outcome: { kind: 'failed' },
      };

      expect(run(...feeFound, notInside, lookUpStarted, failed)).toEqual({
        typed: '1234 abc',
        busy: undefined,
        fieldError: undefined,
        message: { kind: 'look_up_failed' },
        fee: undefined,
        focus: { target: 'field' },
      });
    });

    it('drops an answer for a text no longer in the field', () => {
      const before = run(typed('1234 abc'), lookUpStarted, typed('1234 ab'));

      expect(exitScreen(before, found)).toEqual({ ...before, busy: undefined });
    });
  });

  describe('typing', () => {
    it('removes the panel at once and keeps the field error and the message', () => {
      const failed: ExitAction = { type: 'charged', outcome: { kind: 'failed' } };
      const before = run(...feeFound, chargeStarted, failed);

      expect(exitScreen(before, typed('1234 ab'))).toEqual({
        ...before,
        typed: '1234 ab',
        fee: undefined,
      });
      expect(run(typed('1234 abc'), notInside, typed('x')).fieldError).toEqual(notInside.outcome);
    });
  });

  describe('marking or unmarking the lost ticket', () => {
    it('keeps the fee shown while the new one is looked up', () => {
      const before = run(...feeFound);

      expect(exitScreen(before, recalculationStarted)).toEqual({
        ...before,
        busy: { kind: 'recalculating', lostTicket: true },
      });
    });

    it('shows the new fee and keeps the focus on the checkbox', () => {
      const recalculated: ExitAction = {
        type: 'recalculated',
        outcome: { kind: 'fee', fee: lostFee },
      };
      const failedCharge: ExitAction = { type: 'charged', outcome: { kind: 'failed' } };

      expect(
        run(...feeFound, chargeStarted, failedCharge, recalculationStarted, recalculated),
      ).toEqual({
        typed: '1234 abc',
        busy: undefined,
        fieldError: undefined,
        message: undefined,
        fee: lostFee,
        focus: { target: 'lost_ticket' },
      });
    });

    it.each([[{ kind: 'failed' } as const], [{ kind: 'invalid_plate' } as const]])(
      'keeps the fee and the checkbox as before on %j, and moves the focus to the charge',
      (outcome) => {
        const before = run(...feeFound, recalculationStarted);

        const after = exitScreen(before, { type: 'recalculated', outcome });

        expect(after).toEqual({
          ...before,
          busy: undefined,
          message: { kind: 'charge_failed' },
          focus: { target: 'charge' },
        });
        expect(after.focus).not.toBe(before.focus);
      },
    );

    it('shows that the vehicle is no longer inside', () => {
      const gone: ExitAction = {
        type: 'recalculated',
        outcome: { kind: 'not_inside', plate: '1234ABC' },
      };

      expect(run(...feeFound, recalculationStarted, gone)).toEqual({
        ...run(...feeFound, notInside),
        focus: { target: 'field' },
      });
    });

    it('shows no panel again when the field changed meanwhile', () => {
      const before = run(...feeFound, recalculationStarted, typed('1234 ab'));

      const after = exitScreen(before, {
        type: 'recalculated',
        outcome: { kind: 'fee', fee: lostFee },
      });

      expect(after).toEqual({ ...before, busy: undefined });
    });
  });

  describe('charging', () => {
    it('keeps the panel while the charge is sent', () => {
      const before = run(...feeFound);

      expect(exitScreen(before, chargeStarted)).toEqual({ ...before, busy: { kind: 'charging' } });
    });

    it('confirms the charge, removes the panel and empties the field for the next vehicle', () => {
      const charged: ExitAction = {
        type: 'charged',
        outcome: { kind: 'charged', plate: '1234ABC', amountCents: 500 },
      };

      expect(run(...feeFound, chargeStarted, charged)).toEqual({
        typed: '',
        busy: undefined,
        fieldError: undefined,
        message: { kind: 'charged', plate: '1234ABC', amountCents: 500 },
        fee: undefined,
        focus: { target: 'field' },
      });
    });

    it('confirms a charge also when the field changed meanwhile', () => {
      const charged: ExitAction = {
        type: 'charged',
        outcome: { kind: 'charged', plate: '1234ABC', amountCents: 500 },
      };

      expect(run(...feeFound, chargeStarted, typed('1234 ab'), notInside, charged)).toMatchObject({
        typed: '',
        fieldError: undefined,
        message: charged.outcome,
      });
    });

    it('shows the new fee when it changed, with nothing charged', () => {
      const changed: ExitAction = {
        type: 'charged',
        outcome: { kind: 'fee_changed', fee: { ...fee, amountCents: 750 } },
      };
      const before = run(...feeFound, chargeStarted);

      const after = exitScreen(before, changed);

      expect(after).toEqual({
        ...before,
        busy: undefined,
        fee: { ...fee, amountCents: 750 },
        message: { kind: 'fee_changed', amountCents: 750 },
        focus: { target: 'charge' },
      });
      expect(after.focus).not.toBe(before.focus);
    });

    it('shows no panel again for a changed fee when the field changed meanwhile', () => {
      const changed: ExitAction = {
        type: 'charged',
        outcome: { kind: 'fee_changed', fee: { ...fee, amountCents: 750 } },
      };

      expect(run(...feeFound, chargeStarted, typed('1234 ab'), changed).fee).toBeUndefined();
    });

    it('shows that the vehicle is no longer inside', () => {
      const gone: ExitAction = {
        type: 'charged',
        outcome: { kind: 'not_inside', plate: '1234ABC' },
      };

      expect(run(...feeFound, chargeStarted, gone)).toEqual({
        ...run(...feeFound, notInside),
        focus: { target: 'field' },
      });
    });

    it('keeps the panel as it was when the charge fails', () => {
      const failed: ExitAction = { type: 'charged', outcome: { kind: 'failed' } };
      const before = run(...feeFound, chargeStarted);

      const after = exitScreen(before, failed);

      expect(after).toEqual({
        ...before,
        busy: undefined,
        message: { kind: 'charge_failed' },
        focus: { target: 'charge' },
      });
      expect(after.focus).not.toBe(before.focus);
    });
  });
});
