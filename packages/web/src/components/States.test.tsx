import { ERRORS } from '@bas/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, LoadingState, Skeleton } from './States.tsx';

describe('LoadingState', () => {
  it('FUN-A6: dice qué se está cargando y esconde los bloques al lector', () => {
    render(
      <LoadingState label="Cargando publicaciones">
        <Skeleton className="h-4" />
      </LoadingState>,
    );
    const label = screen.getByText('Cargando publicaciones');
    expect(label.parentElement?.getAttribute('aria-busy')).toBe('true');
    expect(label.nextElementSibling?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('EmptyState', () => {
  it('FUN-A6: título, detalle y salida', () => {
    render(
      <EmptyState title="Todavía no publicaste nada" action={<a href="/vender">Vender</a>}>
        Tus ventas van a aparecer acá.
      </EmptyState>,
    );
    screen.getByRole('heading', { level: 2, name: 'Todavía no publicaste nada' });
    screen.getByText('Tus ventas van a aparecer acá.');
    screen.getByRole('link', { name: 'Vender' });
  });

  it('puede ser el título de la pantalla', () => {
    render(<EmptyState heading="h1" title="No encontramos esta página" />);
    screen.getByRole('heading', { level: 1 });
  });
});

describe('ErrorState', () => {
  it('FUN-A6: siempre ofrece «Reintentar»', async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('FUN-A7: mientras reintenta no repite', async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} retrying />);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar, en curso' }));
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('FUN-A10: sin un texto propio usa el inesperado, con el código para reportarlo', () => {
    render(<ErrorState onRetry={() => {}} reference="k3v9q1" />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(ERRORS.INTERNAL.message);
    expect(alert.textContent).toContain('Código: k3v9q1');
  });
});
