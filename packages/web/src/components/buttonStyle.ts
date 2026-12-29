const VARIANTS = {
  primary: 'bg-accent text-on-accent',
  secondary: 'border border-border-control bg-surface text-text',
  text: 'text-link',
  danger: 'bg-danger text-surface',
};

export type ButtonVariant = keyof typeof VARIANTS;

/**
 * El aspecto de un botón, también para un link que se ve como uno. Con el mouse encima se oscurece:
 * aclararlo con opacidad deja el contraste por debajo de 4,5.
 */
export const buttonStyle = (variant: ButtonVariant = 'primary', className = '') =>
  `inline-flex min-h-button items-center justify-center gap-2 rounded-pill px-6 py-2 text-center font-bold leading-tight transition-[filter] duration-150 hover:brightness-90 aria-disabled:cursor-progress ${VARIANTS[variant]} ${className}`;
