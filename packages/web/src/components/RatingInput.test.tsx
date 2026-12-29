import type { Score } from '@bas/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe.ts';
import { RatingInput } from './RatingInput.tsx';

function Rate() {
  const [value, setValue] = useState<Score | null>(null);
  return <RatingInput label="Puntaje" value={value} onChange={setValue} />;
}

const checked = () =>
  screen
    .queryAllByRole('radio', { checked: true })
    .map((radio) => radio.getAttribute('aria-label'));

let container: HTMLElement;
beforeEach(() => {
  container = render(<Rate />).container;
});

describe('RatingInput', () => {
  it('CAL-A6: un grupo con nombre y los cinco puntajes', () => {
    screen.getByRole('group', { name: 'Puntaje' });
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual([
      '1, Mala',
      '2, Regular',
      '3, Bien',
      '4, Muy bien',
      '5, Excelente',
    ]);
  });

  it('CAL-A7: empieza sin elegir', () => {
    expect(checked()).toEqual([]);
    screen.getByText('Tocá la diana');
  });

  it('CAL-A6: tocar un anillo elige lo mismo que su botón, y se lee qué es', async () => {
    const [, , , ring] = container.querySelectorAll('[data-ring]');
    if (ring) await userEvent.click(ring);
    expect(checked()).toEqual(['4, Muy bien']);
    screen.getByText('Muy bien');

    await userEvent.click(screen.getByRole('radio', { name: '2, Regular' }));
    expect(checked()).toEqual(['2, Regular']);
    screen.getByText('Regular');
  });

  it('el 5 es el centro: los anillos van de afuera hacia adentro', () => {
    const insets = [...container.querySelectorAll<HTMLElement>('[data-ring]')].map((ring) =>
      Number.parseFloat(ring.style.inset),
    );
    expect(insets).toHaveLength(5);
    expect(insets).toEqual(insets.toSorted((a, b) => a - b));
  });

  it('FUN-A15: se puntúa solo con el teclado', async () => {
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(checked()).toEqual(['1, Mala']);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(checked()).toEqual(['3, Bien']);
  });

  it('axe no encuentra nada', async () => {
    expect(await axeViolations(container)).toEqual([]);
  });
});
