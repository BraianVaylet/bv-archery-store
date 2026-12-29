import { CATEGORIES, type Category, codesOf } from '@bas/shared';
import { useEffect, useRef } from 'react';
import { CategoryIcon } from './categoryIcons.tsx';

interface CategoryStripProps {
  value: readonly Category[];
  onChange: (value: Category[]) => void;
}

/** Corre la tira hasta que el botón se vea entero. `scrollIntoView` también movería la página. */
function reveal(strip: HTMLElement | null, selector: string) {
  const button = strip?.querySelector<HTMLElement>(selector);
  if (!strip || !button) return;
  const { scrollLeft, clientWidth } = strip;
  const { offsetLeft, offsetWidth } = button;
  if (offsetLeft < scrollLeft || offsetLeft + offsetWidth > scrollLeft + clientWidth) {
    strip.scrollLeft = offsetLeft - (clientWidth - offsetWidth) / 2;
  }
}

/** Un atajo del filtro de categoría: elegir una deja solo esa (EXP-A12). */
export function CategoryStrip({ value, onChange }: CategoryStripProps) {
  const strip = useRef<HTMLDivElement>(null);
  const chosen = value.join();

  useEffect(() => {
    if (chosen) reveal(strip.current, '[aria-pressed="true"]');
  }, [chosen]);

  const choose = (category: Category) =>
    onChange(value.length === 1 && value[0] === category ? [] : [category]);

  return (
    <fieldset
      aria-label="Categorías"
      // El navegador no corre la tira si el botón ya se ve en parte. Solo con teclado: con el
      // dedo, moverla a mitad del toque lo perdería.
      onFocus={() => reveal(strip.current, ':focus-visible')}
      className="-mx-4 min-w-0 max-md:-mb-4 md:-mx-2"
    >
      <div
        ref={strip}
        className="relative flex scroll-px-1.5 overflow-x-auto overscroll-x-contain px-1.5 py-2 [scrollbar-width:thin] md:gap-1"
      >
        <Option
          label="Todo"
          icon="all"
          selected={value.length === 0}
          onSelect={() => onChange([])}
        />
        {codesOf(CATEGORIES).map((category) => (
          <Option
            key={category}
            label={CATEGORIES[category]}
            icon={category}
            selected={value.includes(category)}
            onSelect={() => choose(category)}
          />
        ))}
      </div>
    </fieldset>
  );
}

interface OptionProps {
  label: string;
  icon: Category | 'all';
  selected: boolean;
  onSelect: () => void;
}

// En el celular entran cuatro y media: la cortada muestra que hay más.
const Option = ({ label, icon, selected, onSelect }: OptionProps) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onSelect}
    className="group flex w-[22vw] max-w-28 shrink-0 cursor-pointer flex-col items-center gap-2.5 hyphens-auto rounded-box px-0.5 font-medium text-label leading-tight aria-pressed:font-bold md:w-23"
  >
    <span className="flex size-15 items-center justify-center rounded-pill bg-surface-2 outline-offset-3 outline-text transition-[filter] duration-150 group-hover:brightness-95 group-aria-pressed:bg-accent group-aria-pressed:outline-2">
      <CategoryIcon name={icon} />
    </span>
    {label}
  </button>
);
