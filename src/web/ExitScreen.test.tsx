// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ExitScreen } from './ExitScreen.tsx';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

const feeAnswer = {
  plate: '1234ABC',
  enteredAt: '2026-12-05T09:10:00+01:00',
  exitAt: '2026-12-05T11:00:00+01:00',
  lostTicket: false,
  amountCents: 500,
};

// The look-up answers at once; every later request waits for an answer that never comes.
const send = vi.fn<typeof fetch>();
let root: Root;

beforeEach(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  send.mockReset();
  send.mockResolvedValueOnce(Response.json(feeAnswer));
  send.mockReturnValue(new Promise(() => {}));
  vi.stubGlobal('fetch', send);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  act(() => {
    root.render(<ExitScreen />);
  });
  await click(button('Buscar'));
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

function button(text: string): HTMLElement {
  const found = [...document.querySelectorAll('button')].find((each) => each.textContent === text);
  if (!found) {
    throw new Error(`No button "${text}"`);
  }
  return found;
}

function lostTicket(): HTMLInputElement {
  const box = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (!box) {
    throw new Error('No checkbox "Ticket perdido"');
  }
  return box;
}

async function click(element: HTMLElement) {
  await act(async () => {
    element.click();
  });
}

it('sends no second charge nor recalculation while a charge is sent', async () => {
  await click(button('Cobrar salida'));
  await click(button('Cobrando…'));
  await click(lostTicket());

  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenLastCalledWith('/api/exits', expect.objectContaining({ method: 'POST' }));
});

it('sends no charge nor second recalculation while the fee is recalculated', async () => {
  await click(lostTicket());
  await click(lostTicket());
  await click(button('Cobrar salida'));

  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenLastCalledWith('/api/exits/fee?plate=1234ABC&lostTicket=true', undefined);
});
