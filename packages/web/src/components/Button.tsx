import type { ComponentProps, MouseEvent } from 'react';
import { type ButtonVariant, buttonStyle } from './buttonStyle.ts';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  /** La acción está en curso: el botón lo dice y no la repite. */
  pending?: boolean;
}

export function Button({
  variant,
  pending = false,
  type = 'button',
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  // `aria-disabled` y no `disabled`: un botón deshabilitado pierde el foco. Cancelar el clic
  // también frena el envío con Enter, porque el navegador lo hace apretando este botón.
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (pending) event.preventDefault();
    else onClick?.(event);
  };

  return (
    <button
      {...rest}
      type={type}
      className={buttonStyle(variant, className)}
      aria-disabled={pending || undefined}
      onClick={handleClick}
    >
      {pending && (
        <span
          aria-hidden="true"
          className="size-5 animate-spin rounded-pill border-2 border-current border-t-transparent"
        />
      )}
      {children}
      {pending && <span className="sr-only">, en curso</span>}
    </button>
  );
}
