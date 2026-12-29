import type { Category } from '@bas/shared';
import { NavIcon } from './icons.tsx';

const PATHS: Record<Category | 'all', string> = {
  all: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8',
  bows: 'M8 3c7 2 9.5 5.5 9.5 9s-2.5 7-9.5 9M8 3v18M3 12h18M18.5 9.5L21 12l-2.5 2.5',
  arrows: 'M5 19L20 4M15.5 4H20v4.5M5 19l-1.5-3.5M5 19l3.5 1.5M8 16l-1.5-3.5M8 16l3.5 1.5',
  sights: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 0 0 0-15M12 2v5M12 17v5M2 12h5M17 12h5',
  scopes: 'M10 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14M10 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5M17 12h5',
  stabilizers: 'M4 20L16 8M13.5 5.5l5 5M16.5 2.5l5 5M4 11l9 9',
  releases:
    'M10 21a3 3 0 0 1-3-3v-1.5a2.3 2.3 0 0 0 0-4.5V8.5A2.5 2.5 0 0 1 9.5 6H10V3h4M10 6h3a4 4 0 0 1 4 4v8a3 3 0 0 1-3 3zM17 12h3',
  rests: 'M12 3a3 3 0 1 0 0 6a3 3 0 0 0 0-6M6.5 7.5L12 13l5.5-5.5M12 13v8M8 21h8',
  bags: 'M3.5 8h17v11.5h-17zM9 8V4.5h6V8M3.5 13.5h17',
  compound_accessories:
    'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M9.5 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5M15.5 15v.01',
  bow_accessories: 'M7.5 4.5h9L21 12l-4.5 7.5h-9L3 12zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6',
  archer_accessories: 'M12 3l7 2.8V11c0 5-3 8-7 10c-4-2-7-5-7-10V5.8z',
  weights: 'M9.2 8a3 3 0 1 1 5.6 0M6.5 8h11L20 20H4z',
  other: 'M5.5 12v.01M12 12v.01M18.5 12v.01',
};

export const CategoryIcon = ({ name }: { name: Category | 'all' }) => (
  <NavIcon path={PATHS[name]} />
);
