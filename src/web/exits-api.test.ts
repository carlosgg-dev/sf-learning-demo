import { afterEach, describe, expect, it, vi } from 'vitest';
import { chargeExit, lookUpFee, type Fee } from './exits-api.ts';

function answer(status: number, body: unknown) {
  const send = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));
  vi.stubGlobal('fetch', send);
  return send;
}

const feeAnswer = {
  plate: '1234ABC',
  enteredAt: '2026-12-05T09:10:00+01:00',
  exitAt: '2026-12-05T11:00:00+01:00',
  lostTicket: false,
  amountCents: 500,
};

const fee: Fee = {
  plate: '1234ABC',
  entry: '05/12/2026 09:10',
  lostTicket: false,
  amountCents: 500,
};

const failures: [number, object][] = [
  [400, { error: 'FST_ERR_CTP_EMPTY_JSON_BODY' }],
  [500, { error: 'Internal Server Error' }],
  [503, {}],
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('lookUpFee', () => {
  it('asks the fee of the plate as typed, with or without the ticket', async () => {
    const send = answer(200, feeAnswer);

    await lookUpFee('1234 abc', false);
    await lookUpFee('12#4', true);

    expect(send).toHaveBeenNthCalledWith(
      1,
      '/api/exits/fee?plate=1234+abc&lostTicket=false',
      undefined,
    );
    expect(send).toHaveBeenNthCalledWith(
      2,
      '/api/exits/fee?plate=12%234&lostTicket=true',
      undefined,
    );
  });

  it('returns the fee with its local entry date and time', async () => {
    answer(200, { ...feeAnswer, lostTicket: true, amountCents: 3000 });

    await expect(lookUpFee('1234 abc', true)).resolves.toEqual({
      kind: 'fee',
      fee: { ...fee, lostTicket: true, amountCents: 3000 },
    });
  });

  it('reports an invalid plate', async () => {
    answer(400, { error: 'invalid_plate' });

    await expect(lookUpFee('12#4ABC', false)).resolves.toEqual({ kind: 'invalid_plate' });
  });

  it('reports a plate that is not inside', async () => {
    answer(404, { error: 'not_inside', plate: '0000ZZZ' });

    await expect(lookUpFee('0000 zzz', false)).resolves.toEqual({
      kind: 'not_inside',
      plate: '0000ZZZ',
    });
  });

  it.each(failures)(
    'reports a failure on %i with an error it does not name',
    async (status, body) => {
      answer(status, body);

      await expect(lookUpFee('1234ABC', false)).resolves.toEqual({ kind: 'failed' });
    },
  );

  it('reports a failure when the entry it gets back is malformed', async () => {
    answer(200, { ...feeAnswer, enteredAt: '09:10' });

    await expect(lookUpFee('1234ABC', false)).resolves.toEqual({ kind: 'failed' });
  });

  it('reports a failure when the server does not answer', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));

    await expect(lookUpFee('1234ABC', false)).resolves.toEqual({ kind: 'failed' });
  });
});

describe('chargeExit', () => {
  it('charges the plate, the ticket and the amount shown', async () => {
    const send = answer(201, { id: 1, ...feeAnswer, exitedAt: feeAnswer.exitAt });

    await chargeExit({ ...fee, lostTicket: true, amountCents: 3000 });

    expect(send).toHaveBeenCalledWith('/api/exits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: '1234ABC', lostTicket: true, amountCents: 3000 }),
    });
  });

  it('returns the plate and the amount charged', async () => {
    answer(201, { id: 1, ...feeAnswer, amountCents: 750, exitedAt: feeAnswer.exitAt });

    await expect(chargeExit(fee)).resolves.toEqual({
      kind: 'charged',
      plate: '1234ABC',
      amountCents: 750,
    });
  });

  it('returns the new fee when it changed', async () => {
    answer(409, { error: 'fee_changed', fee: { ...feeAnswer, amountCents: 750 } });

    await expect(chargeExit(fee)).resolves.toEqual({
      kind: 'fee_changed',
      fee: { ...fee, amountCents: 750 },
    });
  });

  it('reports a plate that is no longer inside', async () => {
    answer(404, { error: 'not_inside', plate: '1234ABC' });

    await expect(chargeExit(fee)).resolves.toEqual({ kind: 'not_inside', plate: '1234ABC' });
  });

  it.each<[number, object]>([...failures, [400, { error: 'invalid_amount' }]])(
    'reports a failure on %i with an error the screen does not show',
    async (status, body) => {
      answer(status, body);

      await expect(chargeExit(fee)).resolves.toEqual({ kind: 'failed' });
    },
  );

  it('reports a failure when the answer is not JSON', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('Bad gateway', { status: 502 })));

    await expect(chargeExit(fee)).resolves.toEqual({ kind: 'failed' });
  });
});
