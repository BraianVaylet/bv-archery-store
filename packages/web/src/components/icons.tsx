import type { ComponentProps } from 'react';

/** Íconos de trazo de 20 px. Acompañan a un texto: solos no le dicen nada al lector de pantalla. */
function Icon({ children, className = 'size-5' }: ComponentProps<'svg'>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const CheckIcon = ({ className }: { className?: string }) => (
  <Icon {...(className && { className })}>
    <path d="m4 10.5 4 4 8-9" />
  </Icon>
);

export const AlertIcon = ({ className }: { className?: string }) => (
  <Icon {...(className && { className })}>
    <circle cx="10" cy="10" r="8" />
    <path d="M10 6v4.5M10 14v0" />
  </Icon>
);
