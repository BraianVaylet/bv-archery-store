import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo, ProgressDiana, Rating } from './Diana.tsx';

const filled = (container: Element) =>
  container.querySelectorAll('circle:not(.stroke-ring-empty)').length;

describe('Logo', () => {
  it.each(['brand', 'onAccent', 'mono'] as const)(
    'la variante %s tiene los cinco anillos',
    (tone) => {
      const { container } = render(<Logo tone={tone} />);
      const circles = [...container.querySelectorAll('circle')];
      expect(circles.map((circle) => circle.getAttribute('r'))).toEqual([
        '24',
        '19',
        '14',
        '9',
        '4',
      ]);
      // Cada anillo se distingue del que lo rodea.
      circles.slice(1).forEach((circle, index) => {
        expect(circle.getAttribute('class')).not.toBe(circles[index]?.getAttribute('class'));
      });
    },
  );

  it('acompaña al nombre: el lector no lo lee dos veces', () => {
    const { container } = render(<Logo />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Rating', () => {
  it('el promedio siempre va escrito, no solo dibujado', () => {
    const { container } = render(<Rating average={4.9} />);
    expect(container.textContent).toBe('4,9 de 5');
  });

  it.each([
    [1, 1],
    [4.4, 4],
    [4.5, 5],
    [5, 5],
  ])('con %f completa %i anillos', (average, rings) => {
    const { container } = render(<Rating average={average} />);
    expect(filled(container)).toBe(rings);
  });

  it('PER-A6: sin calificaciones lo dice, y no muestra 0', () => {
    const { container } = render(<Rating average={null} />);
    screen.getByText('Sin calificaciones todavía');
    expect(filled(container)).toBe(0);
    expect(container.textContent).not.toMatch(/\d/);
  });
});

describe('ProgressDiana', () => {
  it.each([
    [0, 0],
    [1, 1],
    [3, 2],
    [6, 4],
    [7, 5],
  ])('PUB-A12: con %i de 7 datos completa %i anillos', (done, rings) => {
    const { container } = render(<ProgressDiana done={done} total={7} />);
    expect(filled(container)).toBe(rings);
  });
});
