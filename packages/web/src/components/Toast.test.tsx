import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './Toast.tsx';

function Share() {
  const toast = useToast();
  return (
    <>
      <button type="button" onClick={() => toast('Link copiado')}>
        Copiar
      </button>
      <button type="button" onClick={() => toast('Publicación borrada')}>
        Borrar
      </button>
    </>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  render(
    <ToastProvider>
      <Share />
    </ToastProvider>,
  );
});
afterEach(() => {
  vi.useRealTimers();
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('Toast', () => {
  it('la región ya está antes del primer aviso: así el lector lo anuncia', () => {
    expect(screen.getByRole('status').textContent).toBe('');
    press('Copiar');
    expect(screen.getByRole('status').textContent).toBe('Link copiado');
  });

  it('se va solo', () => {
    press('Copiar');
    wait(5000);
    expect(screen.getByRole('status').textContent).toBe('Link copiado');
    wait(1000);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('uno nuevo reemplaza al anterior y tiene su propio tiempo', () => {
    press('Copiar');
    wait(5000);
    press('Borrar');
    wait(5000);
    expect(screen.getByRole('status').textContent).toBe('Publicación borrada');
  });

  it('el mismo aviso dos veces se anuncia dos veces', () => {
    press('Copiar');
    const first = screen.getByRole('status').firstChild;
    press('Copiar');
    expect(screen.getByRole('status').firstChild).not.toBe(first);
  });
});
