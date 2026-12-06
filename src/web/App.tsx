import type { ReactNode } from 'react';
import { EntryScreen } from './EntryScreen.tsx';
import { ExitScreen } from './ExitScreen.tsx';
import { VehiclesInsideScreen } from './VehiclesInsideScreen.tsx';

const START = { href: '/', name: 'Entrada', Screen: EntryScreen };
const SCREENS = [
  START,
  { href: '/salida', name: 'Salida', Screen: ExitScreen },
  { href: '/dentro', name: 'Dentro', Screen: VehiclesInsideScreen },
];

export function App() {
  const current = SCREENS.find(({ href }) => href === window.location.pathname) ?? START;
  return (
    <>
      <nav className="nav-bar" aria-label="Pantallas">
        {SCREENS.map((screen) => (
          <NavLink key={screen.href} href={screen.href} current={screen === current}>
            {screen.name}
          </NavLink>
        ))}
      </nav>
      <current.Screen />
    </>
  );
}

interface NavLinkProps {
  readonly href: string;
  readonly current: boolean;
  readonly children: ReactNode;
}

function NavLink({ href, current, children }: NavLinkProps) {
  return (
    <a className="nav-bar__link" href={href} aria-current={current ? 'page' : undefined}>
      {children}
    </a>
  );
}
