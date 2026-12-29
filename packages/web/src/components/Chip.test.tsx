import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ChipGroup, ChipRadios } from './Chip.tsx';

const DISCIPLINES = [
  { value: 'recurve', label: 'Recurvo' },
  { value: 'compound', label: 'Compuesto' },
  { value: 'barebow', label: 'Barebow' },
] as const;

const pressed = () =>
  screen.getAllByRole('button', { pressed: true }).map((chip) => chip.textContent);

function Toggles({ multiple }: { multiple: boolean }) {
  const [value, setValue] = useState<readonly string[]>([]);
  return (
    <ChipGroup
      label="Disciplina"
      options={DISCIPLINES}
      value={value}
      onChange={setValue}
      multiple={multiple}
    />
  );
}

describe('ChipGroup', () => {
  it('el grupo tiene nombre', () => {
    render(<Toggles multiple />);
    screen.getByRole('group', { name: 'Disciplina' });
  });

  it('PUB-A13: admite varios, en el orden del catálogo', async () => {
    render(<Toggles multiple />);
    await userEvent.click(screen.getByRole('button', { name: 'Barebow' }));
    await userEvent.click(screen.getByRole('button', { name: 'Recurvo' }));
    expect(pressed()).toEqual(['Recurvo', 'Barebow']);
  });

  it('PUB-A13: de un solo valor, elegir otro reemplaza', async () => {
    render(<Toggles multiple={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Recurvo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Compuesto' }));
    expect(pressed()).toEqual(['Compuesto']);
  });

  it.each([true, false])('PUB-A13: tocar el elegido lo quita (varios: %s)', async (multiple) => {
    render(<Toggles multiple={multiple} />);
    const chip = screen.getByRole('button', { name: 'Recurvo' });
    await userEvent.click(chip);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(chip);
    expect(chip.getAttribute('aria-pressed')).toBe('false');
  });

  it('entrega los valores en el orden del catálogo', async () => {
    let last: readonly string[] = [];
    render(
      <ChipGroup
        label="Disciplina"
        options={DISCIPLINES}
        value={['barebow']}
        onChange={(value) => {
          last = value;
        }}
        multiple
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Recurvo' }));
    expect(last).toEqual(['recurve', 'barebow']);
  });

  it('el elegido se distingue sin depender del color', async () => {
    render(<Toggles multiple />);
    const chip = screen.getByRole('button', { name: 'Recurvo' });
    expect(chip.querySelector('svg')).toBeNull();
    await userEvent.click(chip);
    expect(chip.querySelector('svg')).not.toBeNull();
  });
});

function Currency() {
  const [value, setValue] = useState('ARS');
  return (
    <ChipRadios
      label="Moneda"
      options={[
        { value: 'ARS', label: '$ Pesos' },
        { value: 'USD', label: 'US$ Dólares' },
      ]}
      value={value}
      onChange={setValue}
    />
  );
}

describe('ChipRadios', () => {
  it('PUB-A8: siempre hay uno elegido y las flechas lo cambian', async () => {
    render(<Currency />);
    screen.getByRole('group', { name: 'Moneda' });
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '$ Pesos' }));
    await userEvent.keyboard('{ArrowRight}');
    screen.getByRole('radio', { name: 'US$ Dólares', checked: true });
    await userEvent.click(screen.getByRole('radio', { name: 'US$ Dólares' }));
    screen.getByRole('radio', { name: 'US$ Dólares', checked: true });
  });

  it('dos grupos en la misma pantalla no se pisan', async () => {
    render(
      <>
        <Currency />
        <Currency />
      </>,
    );
    const [, dollars] = screen.getAllByRole('radio');
    if (dollars) await userEvent.click(dollars);
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(2);
  });
});
