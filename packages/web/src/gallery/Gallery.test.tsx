import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../test/axe.ts';
import { Gallery } from './Gallery.tsx';

/** Un grupo de radio es una sola parada: el elegido o, si no hay, el primero. */
function isTabStop(control: HTMLElement, _: number, all: HTMLElement[]): boolean {
  if (!(control instanceof HTMLInputElement) || control.type !== 'radio') return true;
  const group = all.filter(
    (other) => other instanceof HTMLInputElement && other.name === control.name,
  );
  return control === (group.find((radio) => radio.matches(':checked')) ?? group[0]);
}

describe('galería de componentes', () => {
  it('axe no encuentra nada', async () => {
    const { container } = render(<Gallery />);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('axe no encuentra nada con los errores y el diálogo a la vista', async () => {
    const { container } = render(<Gallery />);
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Borrar publicación' }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(container.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(0);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('FUN-A15: con Tab se llega a todos los controles', async () => {
    const { container } = render(<Gallery />);
    const controls = [
      ...container.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea'),
    ].filter(isTabStop);
    expect(controls.length).toBeGreaterThan(15);
    const reached = [];
    for (const _ of controls) {
      await userEvent.tab();
      reached.push(document.activeElement);
    }
    expect(reached).toEqual(controls);
  });
});
