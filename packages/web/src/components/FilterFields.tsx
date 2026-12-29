import {
  CATEGORIES,
  CONDITIONS,
  CURRENCIES,
  CURRENCY_NAMES,
  codesOf,
  DISCIPLINES,
  formatNumber,
  formatPrice,
  HANDS,
  LIMITS,
  PROVINCES,
  parsePrice,
  type Search,
} from '@bas/shared';
import { useQuery } from '@tanstack/react-query';
import { type FocusEvent, type ReactNode, useState } from 'react';
import { describeError } from '../api/client.ts';
import { brandsQuery } from '../api/listings.ts';
import { useDraft } from '../hooks/useDraft.ts';
import { ChipGroup, type Option } from './Chip.tsx';
import { type ControlProps, Field } from './Field.tsx';
import { ErrorState, LoadingState, Skeleton } from './States.tsx';

const options = <T extends string>(catalog: Readonly<Record<T, string>>): Option<T>[] =>
  codesOf(catalog).map((value) => ({ value, label: catalog[value] }));

const CATEGORY = options(CATEGORIES);
const DISCIPLINE = options(DISCIPLINES);
const CONDITION = options(CONDITIONS);
const PROVINCE = options(PROVINCES);
/** Sin «Ambos»: esas ya vienen con cualquiera de las dos (EXP-A8). */
const HAND = options(HANDS).filter(({ value }) => value !== 'both');
const CURRENCY = CURRENCIES.map((value) => {
  const name = CURRENCY_NAMES[value];
  return { value, label: name.charAt(0).toUpperCase() + name.slice(1) };
});

interface FilterFieldsProps {
  search: Search;
  onChange: (changes: Partial<Search>, options?: { replace: boolean }) => void;
  /** Debajo del precio. */
  priceNotice?: ReactNode;
}

/** Los filtros de EXP-A7: una pantalla en el celular, un panel en escritorio. */
export const FilterFields = ({ search, onChange, priceNotice }: FilterFieldsProps) => (
  <div className="flex flex-col gap-8">
    <Choices
      label="Categoría"
      options={CATEGORY}
      value={search.category}
      onChange={(category) => onChange({ category })}
    />
    <Choices
      label="Disciplina"
      options={DISCIPLINE}
      value={search.discipline}
      onChange={(discipline) => onChange({ discipline })}
    />
    <Choices
      label="Estado"
      options={CONDITION}
      value={search.condition}
      onChange={(condition) => onChange({ condition })}
    />
    <div className="flex flex-col gap-4">
      <PriceRange
        search={search}
        // Como en el buscador: poner un rango se deshace con «Atrás»; corregirlo, no.
        onChange={(range) =>
          onChange(range, { replace: search.min !== null || search.max !== null })
        }
      />
      <ChipGroup
        label="Moneda"
        options={CURRENCY}
        value={search.currency ? [search.currency] : []}
        onChange={([currency = null]) => onChange({ currency })}
      />
      {priceNotice}
    </div>
    <Choices
      label="Mano"
      options={HAND}
      value={search.hand}
      onChange={(hand) => onChange({ hand })}
    />
    <Choices
      label="Provincia"
      options={PROVINCE}
      value={search.province}
      onChange={(province) => onChange({ province })}
    />
    {/* Al final: es lo único que se baja, y al llegar no mueve a los demás. */}
    <Brands value={search.brand} onChange={(brand) => onChange({ brand })} />
  </div>
);

const FEW = 8;

interface ChoicesProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: readonly T[];
  onChange: (value: T[]) => void;
}

/** Varios a la vez. Una lista larga muestra las primeras, y siempre las elegidas. */
function Choices<T extends string>({ label, options, value, onChange }: ChoicesProps<T>) {
  const [showsAll, setShowsAll] = useState(false);
  // Al quitar una que estaba más abajo sigue a la vista: si se fuera, se iría con el foco.
  const [kept, setKept] = useState<readonly T[]>([]);
  // Esconder una o dos no ahorra lugar: el botón ocupa lo mismo.
  const isLong = options.length > FEW + 2;

  const isShown = (option: T, index: number) =>
    showsAll || !isLong || index < FEW || value.includes(option) || kept.includes(option);

  const change = (next: T[]) => {
    setKept([...kept, ...value]);
    onChange(next);
  };

  return (
    <ChipGroup
      label={label}
      options={options.filter((option, index) => isShown(option.value, index))}
      value={value}
      onChange={change}
      multiple
    >
      {isLong && (
        <button
          type="button"
          aria-expanded={showsAll}
          onClick={() => {
            setShowsAll(!showsAll);
            setKept([]);
          }}
          className="min-h-control cursor-pointer px-2 font-bold text-link"
        >
          {showsAll ? 'Ver menos' : `Ver todas (${options.length})`}
        </button>
      )}
    </ChipGroup>
  );
}

function Brands({ value, onChange }: Pick<ChoicesProps<string>, 'value' | 'onChange'>) {
  const { data, error, refetch, isFetching } = useQuery(brandsQuery);
  if (!data) {
    return error ? (
      <ErrorState {...describeError(error)} onRetry={() => void refetch()} retrying={isFetching} />
    ) : (
      <LoadingState label="Cargando marcas">
        <Skeleton className="h-28" />
      </LoadingState>
    );
  }

  const names = [...data.items].sort((a, b) => b.count - a.count).map(({ name }) => name);
  // Una marca de la dirección que ya no tiene publicaciones: sin esto no se podría quitar.
  const gone = value.filter((name) => !names.includes(name));
  const brands = [...names, ...gone].map((name) => ({ value: name, label: name }));

  return brands.length > 0 ? (
    <Choices label="Marca" options={brands} value={value} onChange={onChange} />
  ) : null;
}

type Range = Pick<Search, 'min' | 'max'>;
type RangeDraft = Record<keyof Range, string>;

const readAmount = (text: string): number | null => {
  const amount = parsePrice(text)?.amount ?? 0;
  return amount >= LIMITS.price.min && amount <= LIMITS.price.max ? amount : null;
};

const toRange = (draft: RangeDraft): Range => {
  const min = readAmount(draft.min);
  const max = readAmount(draft.max);
  return min !== null && max !== null && min > max ? { min: max, max: min } : { min, max };
};

const toRangeDraft = ({ min, max }: Range): RangeDraft => ({
  min: min === null ? '' : formatNumber(min),
  max: max === null ? '' : formatNumber(max),
});

interface PriceRangeProps {
  search: Search;
  onChange: (range: Range) => void;
}

function PriceRange({ search, onChange }: PriceRangeProps) {
  const { draft, setDraft, send } = useDraft({
    value: { min: search.min, max: search.max },
    toDraft: toRangeDraft,
    toValue: toRange,
    onSend: onChange,
  });
  const currency = search.currency ?? 'ARS';

  // Recién al salir de los dos campos: ordenarlos antes cambiaría el que se está por corregir.
  const leave = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    send();
    setDraft(toRangeDraft(toRange(draft)));
  };

  const input = (name: keyof Range, placeholder: string) => (control: ControlProps) => (
    <input
      {...control}
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      value={draft[name]}
      onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
    />
  );

  return (
    <fieldset onBlur={leave} className="min-w-0">
      <legend className="mb-2 font-bold">Precio</legend>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde">{input('min', formatPrice({ amount: 0, currency }))}</Field>
        <Field label="Hasta">{input('max', 'Sin tope')}</Field>
      </div>
    </fieldset>
  );
}
