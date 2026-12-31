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

/** Los de la navegación y las categorías, de 24 px y trazo más fino. */
export const NavIcon = ({
  className = 'size-6',
  path,
}: {
  className?: string | undefined;
  path: string;
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className={`${className} shrink-0`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={path} />
  </svg>
);

export const ExploreIcon = () => (
  <NavIcon path="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8" />
);

export const PlusIcon = ({ className }: { className?: string }) => (
  <NavIcon className={className} path="M12 5v14M5 12h14" />
);

export const TagIcon = () => (
  <NavIcon path="M3.5 12.5V4.5a1 1 0 0 1 1-1h8L21 12l-8.5 8.5zM8 8v.01" />
);

export const UserIcon = () => (
  <NavIcon path="M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
);

export const SearchIcon = () => (
  <NavIcon path="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16.2 16.2L21 21" />
);

export const FilterIcon = () => (
  <NavIcon path="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5M8 14.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5" />
);

export const CloseIcon = ({ className }: { className?: string }) => (
  <NavIcon className={className} path="M6 6l12 12M18 6L6 18" />
);
