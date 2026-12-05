import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerEntry } from './register-entry.ts';

function answer(status: number, body: unknown) {
  const send = vi.fn<typeof fetch>(() => Promise.resolve(Response.json(body, { status })));
  vi.stubGlobal('fetch', send);
  return send;
}

describe('registerEntry', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the plate as typed to the entries API', async () => {
    const send = answer(201, { id: 1, plate: '1234ABC', enteredAt: '2026-12-05T10:15:42+01:00' });

    await registerEntry('1234 abc');

    expect(send).toHaveBeenCalledWith('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plate: '1234 abc' }),
    });
  });

  it('returns the registered plate and its local entry time', async () => {
    answer(201, { id: 1, plate: '1234ABC', enteredAt: '2026-12-05T22:05:42+01:00' });

    await expect(registerEntry('1234 abc')).resolves.toEqual({
      kind: 'registered',
      plate: '1234ABC',
      time: '22:05',
    });
  });

  it('reports an invalid plate', async () => {
    answer(400, { error: 'invalid_plate' });

    await expect(registerEntry('12#4ABC')).resolves.toEqual({ kind: 'invalid_plate' });
  });

  it('reports a plate already inside', async () => {
    answer(409, { error: 'already_inside', plate: '5678DEF' });

    await expect(registerEntry('5678 def')).resolves.toEqual({
      kind: 'already_inside',
      plate: '5678DEF',
    });
  });

  it.each([
    [400, { error: 'FST_ERR_CTP_EMPTY_JSON_BODY' }],
    [500, { error: 'Internal Server Error' }],
    [503, {}],
  ])(
    'reports a failure when the server answers %i with an error it does not name',
    async (status, body) => {
      answer(status, body);

      await expect(registerEntry('1234ABC')).resolves.toEqual({ kind: 'failed' });
    },
  );

  it('reports a failure when the answer is not JSON', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('Bad gateway', { status: 502 })));

    await expect(registerEntry('1234ABC')).resolves.toEqual({ kind: 'failed' });
  });

  it('reports a failure when the server does not answer', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));

    await expect(registerEntry('1234ABC')).resolves.toEqual({ kind: 'failed' });
  });
});
