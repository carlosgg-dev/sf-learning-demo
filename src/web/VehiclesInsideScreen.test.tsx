// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { VehiclesInsideScreen } from './VehiclesInsideScreen.tsx';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

const send = vi.fn<typeof fetch>();
let root: Root;

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  send.mockReset();
  vi.stubGlobal('fetch', send);
  root = createRoot(document.body.appendChild(document.createElement('div')));
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function open() {
  await act(async () => {
    root.render(<VehiclesInsideScreen />);
  });
}

function screenText(): string {
  return document.querySelector('main')?.textContent ?? '';
}

it('shows it is loading until the list arrives, with no count, filter or table', async () => {
  send.mockReturnValue(new Promise(() => {}));

  await open();

  expect(screenText()).toBe('Vehículos dentroCargando…');
  expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('Cargando…');
  expect(document.querySelector('input, table')).toBeNull();
});

it.each([
  ['the server answers an error', () => Promise.resolve(Response.json({}, { status: 500 }))],
  ['the server does not answer', () => Promise.reject(new TypeError('Failed to fetch'))],
])('says the list could not be read when %s', async (_, failure) => {
  send.mockImplementation(failure);

  await open();

  expect(document.querySelector('[role="alert"]')?.textContent).toBe(
    'No se ha podido cargar la lista. Recarga la página para intentarlo de nuevo.',
  );
  expect(screenText()).not.toMatch(/Hay|Cargando/);
  expect(document.querySelector('input, table')).toBeNull();
});

it('says no vehicle is inside, with no count, filter or table', async () => {
  send.mockResolvedValue(Response.json({ vehicles: [] }));

  await open();

  expect(screenText()).toBe('Vehículos dentroNo hay vehículos dentro.');
  expect(document.querySelector('input, table')).toBeNull();
});

it('gives the focus to no control when the list arrives', async () => {
  send.mockResolvedValue(
    Response.json({ vehicles: [{ plate: '4321BCD', enteredAt: '2026-12-05T08:40:00+01:00' }] }),
  );

  await open();

  expect(document.querySelector('table')).not.toBeNull();
  expect(document.activeElement).toBe(document.body);
});
