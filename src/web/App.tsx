import type { ReactNode } from 'react';
import { EntryScreen } from './EntryScreen.tsx';
import { ExitScreen } from './ExitScreen.tsx';

export function App() {
  const onExitScreen = window.location.pathname === '/salida';
  return (
    <>
      <nav className="nav-bar" aria-label="Pantallas">
        <NavLink href="/" current={!onExitScreen}>
          Entrada
        </NavLink>
        <NavLink href="/salida" current={onExitScreen}>
          Salida
        </NavLink>
      </nav>
      {onExitScreen ? <ExitScreen /> : <EntryScreen />}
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
