import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadVehiclesInside } from './vehicles-inside-api.ts';

function answer(response: Promise<Response>) {
  const send = vi.fn<typeof fetch>(() => response);
  vi.stubGlobal('fetch', send);
  return send;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadVehiclesInside', () => {
  it('reads every vehicle inside with its local entry date and time, in the order given', async () => {
    const send = answer(
      Promise.resolve(
        Response.json({
          vehicles: [
            { plate: '2468GHJ', enteredAt: '2026-12-05T09:55:00+01:00' },
            { plate: '7788KLM', enteredAt: '2026-12-04T19:05:59+01:00' },
          ],
        }),
      ),
    );

    await expect(loadVehiclesInside()).resolves.toEqual({
      kind: 'loaded',
      vehicles: [
        { plate: '2468GHJ', entry: '05/12/2026 09:55' },
        { plate: '7788KLM', entry: '04/12/2026 19:05' },
      ],
    });
    expect(send).toHaveBeenCalledWith('/api/vehicles-inside');
  });

  it('reads an empty list', async () => {
    answer(Promise.resolve(Response.json({ vehicles: [] })));

    await expect(loadVehiclesInside()).resolves.toEqual({ kind: 'loaded', vehicles: [] });
  });

  it.each([
    [500, { error: 'Internal Server Error' }],
    [404, { vehicles: [] }],
  ])('reports a failure when the server answers %i', async (status, body) => {
    answer(Promise.resolve(Response.json(body, { status })));

    await expect(loadVehiclesInside()).resolves.toEqual({ kind: 'failed' });
  });

  it('reports a failure when the server does not answer', async () => {
    answer(Promise.reject(new TypeError('Failed to fetch')));

    await expect(loadVehiclesInside()).resolves.toEqual({ kind: 'failed' });
  });
});
