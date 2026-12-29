import { type ReactNode, useId } from 'react';
import { AlertIcon } from './icons.tsx';

export interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  label: string;
  help?: string | undefined;
  error?: string | null | undefined;
  /** Caracteres que quedan. Negativo si se pasó: se avisa, no se corta lo que alguien pegó. */
  remaining?: number | undefined;
  /** El control: `(control) => <input {...control} type="email" />`. */
  children: (control: ControlProps) => ReactNode;
}

/** El `id` del error de un campo. `Form` lo usa para anunciarlo. */
export const errorId = (controlId: string) => `${controlId}-error`;

function remainingText(remaining: number): string {
  const count = Math.abs(remaining);
  const characters = count === 1 ? '1 carácter' : `${count} caracteres`;
  if (remaining < 0) return `${count === 1 ? 'Sobra' : 'Sobran'} ${characters}.`;
  return `Te ${count === 1 ? 'queda' : 'quedan'} ${characters}.`;
}

export function Field({ label, help, error, remaining, children }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const helpText = [help, remaining === undefined ? '' : remainingText(remaining)]
    .filter(Boolean)
    .join(' ');
  const describedBy = [error && errorId(id), helpText && helpId].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {children({
        id,
        className:
          'min-h-button w-full rounded-box border border-border-control bg-surface px-4 py-3 aria-invalid:border-2 aria-invalid:border-danger',
        'aria-invalid': Boolean(error),
        'aria-describedby': describedBy || undefined,
      })}
      {error && (
        <p id={errorId(id)} className="flex items-center gap-2 text-danger text-secondary">
          <AlertIcon />
          {error}
        </p>
      )}
      {helpText && (
        <p id={helpId} className="text-secondary text-text-muted">
          {helpText}
        </p>
      )}
    </div>
  );
}
