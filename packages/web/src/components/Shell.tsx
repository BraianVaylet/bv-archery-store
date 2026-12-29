import { APP_NAME } from '@bas/shared';
import { useEffect, useRef } from 'react';
import {
  Link,
  type Location,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { OFFLINE_MESSAGE } from '../api/client.ts';
import { useOnline } from '../hooks/useOnline.ts';
import { Logo } from './Diana.tsx';
import { BottomNav, TopNav } from './Navigation.tsx';

/**
 * Toda página recién abierta tiene la clave `default`: sin la dirección, un link abierto en la misma
 * pestaña empezaría en el punto donde quedó la página anterior.
 */
const scrollKey = ({ key, pathname, search }: Location) =>
  key === 'default' ? pathname + search : key;

/** Lo que rodea a todas las pantallas. */
export function Shell() {
  const { pathname } = useLocation();
  const online = useOnline();
  // Una pantalla con su propio botón fijo ocupa todo el celular.
  const hasOwnActions = useMatches().some(
    ({ handle }) => (handle as { hasOwnActions?: boolean } | undefined)?.hasOwnActions,
  );
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);

  // Sin esto el lector de pantalla no se entera del cambio.
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    const target = main.current?.querySelector('h1') ?? main.current;
    // La posición la decide `ScrollRestoration`.
    target?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:rounded-box focus:bg-surface focus:p-4 focus:text-link"
      >
        Ir al contenido
      </a>
      <div role="status" className="sticky top-0 z-10 bg-text text-center text-surface">
        {!online && <p className="px-4 py-3">{OFFLINE_MESSAGE}</p>}
      </div>
      <header className={`md:border-line md:border-b ${hasOwnActions ? 'max-md:hidden' : ''}`}>
        <div className="mx-auto flex max-w-desktop items-center justify-between gap-6 px-4 pt-2 md:px-10 md:py-3">
          <Link
            to="/"
            aria-label={`${APP_NAME}, ir al inicio`}
            className="flex min-h-control items-center gap-3 font-display font-extrabold text-heading"
          >
            <Logo className="size-8 md:size-10" />
            {APP_NAME}
          </Link>
          <TopNav />
        </div>
      </header>
      <main
        id="contenido"
        ref={main}
        tabIndex={-1}
        className="mx-auto flex max-w-desktop flex-col gap-6 px-4 pt-4 pb-28 md:px-10 md:pt-12 md:pb-20"
      >
        <Outlet />
      </main>
      {!hasOwnActions && <BottomNav />}
      <ScrollRestoration getKey={scrollKey} />
    </>
  );
}
