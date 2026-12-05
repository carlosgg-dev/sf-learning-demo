import { afterEach, describe, expect, it, vi } from 'vitest';
import { localTimeOf, registerEntry } from './register-entry.ts';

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

  it('reports a failure when the entry time it gets back is malformed', async () => {
    answer(201, { id: 1, plate: '1234ABC', enteredAt: '22:05' });

    await expect(registerEntry('1234ABC')).resolves.toEqual({ kind: 'failed' });
  });

  it('reports a failure when the server does not answer', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));

    await expect(registerEntry('1234ABC')).resolves.toEqual({ kind: 'failed' });
  });
});

describe('localTimeOf', () => {
  it.each([
    ['2026-12-05T22:05:42+01:00', '22:05'],
    ['2026-07-02T00:30:00+02:00', '00:30'],
    ['2026-03-01T09:59:59-05:00', '09:59'],
  ])('reads %s as %s', (enteredAt, time) => {
    expect(localTimeOf(enteredAt)).toBe(time);
  });

  it.each([
    '',
    '22:05',
    '2026-12-05T22:05:42Z',
    '2026-12-05T22:05:42.5+01:00',
    '2026-12-05 22:05:42+01:00',
    '2026-12-5T22:05:42+01:00',
    'x2026-12-05T22:05:42+01:00',
    '2026-12-05T22:05:42+01:00x',
    '2026-12-05T2:05:42+01:00',
    '2026-12-05T22:5:42+01:00',
    '2026-12-05T22:05+01:00',
  ])('rejects the malformed entry time %j', (enteredAt) => {
    expect(() => localTimeOf(enteredAt)).toThrow(
      new RangeError(`Not a local date-time with offset: ${enteredAt}`),
    );
  });
});
