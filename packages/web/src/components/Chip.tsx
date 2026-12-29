import { type ReactNode, useId } from 'react';
import { CheckIcon } from './icons.tsx';

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface GroupProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
}

const CHIP =
  'inline-flex min-h-control cursor-pointer items-center gap-2 rounded-pill border-[1.5px] px-4 py-2';
const chipStyle = (selected: boolean) =>
  `${CHIP} ${selected ? 'border-link bg-selected font-medium' : 'border-border-control bg-surface'}`;

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

interface ChipGroupProps<T extends string> extends GroupProps<T> {
  value: readonly T[];
  onChange: (value: T[]) => void;
  multiple?: boolean;
  /** Después de las opciones, como «Ver todas». */
  children?: ReactNode;
}

/** Opciones que se pueden dejar sin elegir: tocar la elegida la quita. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  multiple = false,
  children,
}: ChipGroupProps<T>) {
  const toggle = (toggled: T) => {
    const isOn = (option: T) =>
      option === toggled ? !value.includes(option) : multiple && value.includes(option);
    onChange(options.map((option) => option.value).filter(isOn));
  };

  return (
    <Group label={label}>
      {options.map((option) => {
        const selected = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            className={chipStyle(selected)}
            onClick={() => toggle(option.value)}
          >
            {selected && <CheckIcon />}
            {option.label}
          </button>
        );
      })}
      {children}
    </Group>
  );
}

interface ChipRadiosProps<T extends string> extends GroupProps<T> {
  value: T;
  onChange: (value: T) => void;
}

/** Opciones en las que siempre hay una elegida, como la moneda. */
export function ChipRadios<T extends string>({
  label,
  options,
  value,
  onChange,
}: ChipRadiosProps<T>) {
  const name = useId();
  return (
    <Group label={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <label
            key={option.value}
            className={`${chipStyle(selected)} has-focus-visible:outline-3 has-focus-visible:outline-link has-focus-visible:outline-offset-2`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={selected}
              onChange={() => onChange(option.value)}
            />
            {selected && <CheckIcon />}
            {option.label}
          </label>
        );
      })}
    </Group>
  );
}
