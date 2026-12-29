import { APP_NAME } from '@bas/shared';
import { type ReactNode, useEffect, useRef } from 'react';

const STYLES = {
  title: 'text-balance font-display font-extrabold text-title',
  heading: 'font-bold font-display text-heading',
};

interface PageTitleProps {
  children: string;
  look?: keyof typeof STYLES;
}

/** El título de una pantalla, en la página y en la pestaña. */
export function PageTitle({ children, look = 'title' }: PageTitleProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Al cambiar de pantalla, `Shell` deja el foco en `main` si el título todavía no llegó.
  useEffect(() => {
    if (document.activeElement?.localName === 'main')
      heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <title>{`${children} · ${APP_NAME}`}</title>
      <h1 ref={heading} tabIndex={-1} className={STYLES[look]}>
        {children}
      </h1>
    </>
  );
}

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <>
    <PageTitle>{title}</PageTitle>
    {children}
  </>
);
