import { ERRORS } from '@bas/shared';
import type { ReactNode } from 'react';
import { Button } from './Button.tsx';
import { PageTitle } from './Page.tsx';

/** Un bloque gris con la forma de lo que va a venir. Reserva el lugar para que nada salte. */
export const Skeleton = ({ className = '' }: { className?: string }) => (
  <div className={`animate-pulse rounded-box bg-surface-3 ${className}`} />
);

export function LoadingState({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div aria-busy="true">
      <p className="sr-only">{label}</p>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

const LAYOUT = 'mx-auto flex max-w-phone flex-col items-center gap-4 px-4 py-12 text-center';

interface EmptyStateProps {
  title: string;
  /** `h1` si ocupa la pantalla entera. */
  heading?: 'h1' | 'h2';
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, heading = 'h2', children, action }: EmptyStateProps) {
  return (
    <div className={LAYOUT}>
      {heading === 'h1' ? (
        <PageTitle look="heading">{title}</PageTitle>
      ) : (
        <h2 className="font-bold font-display text-heading">{title}</h2>
      )}
      {children && <p className="text-text-muted">{children}</p>}
      {action}
    </div>
  );
}

interface ErrorStateProps {
  message?: string;
  /** El `requestId` de la respuesta. */
  reference?: string | undefined;
  onRetry: () => void;
  retrying?: boolean;
}

export function ErrorState({
  message = ERRORS.INTERNAL.message,
  reference,
  onRetry,
  retrying = false,
}: ErrorStateProps) {
  return (
    <div className={LAYOUT}>
      <div role="alert" className="flex flex-col gap-2">
        <p className="font-bold">{message}</p>
        {reference && <p className="text-secondary text-text-muted">Código: {reference}</p>}
      </div>
      <Button variant="secondary" pending={retrying} onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}
