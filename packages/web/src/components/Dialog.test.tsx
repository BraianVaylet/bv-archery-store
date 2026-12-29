import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog, initialFocus } from './Dialog.tsx';

const dialog = () => document.querySelector('dialog');

describe('Dialog', () => {
  it('se abre como modal, con su título como nombre', () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    render(
      <Dialog open title="¿Borrar esta publicación?" onClose={() => {}}>
        No se puede deshacer.
      </Dialog>,
    );
    expect(showModal).toHaveBeenCalledTimes(1);
    screen.getByRole('dialog', { name: '¿Borrar esta publicación?' });
    showModal.mockRestore();
  });

  it('cerrado no deja su contenido en la página', () => {
    render(
      <Dialog open={false} title="Borrar" onClose={() => {}}>
        <input aria-label="Motivo" />
      </Dialog>,
    );
    expect(dialog()?.open).toBe(false);
    expect(dialog()?.textContent).toBe('');
  });

  it('avisa una sola vez cuando la persona lo cierra', () => {
    const onClose = vi.fn();
    const screenWith = (open: boolean) => (
      <Dialog open={open} title="Borrar" onClose={onClose}>
        Texto
      </Dialog>
    );
    const { rerender } = render(screenWith(true));
    dialog()?.close();
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(screenWith(false));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cerrarlo desde la pantalla no vuelve a avisar', () => {
    const onClose = vi.fn();
    const screenWith = (open: boolean) => (
      <Dialog open={open} title="Borrar" onClose={onClose}>
        Texto
      </Dialog>
    );
    const { rerender } = render(screenWith(true));
    rerender(screenWith(false));
    expect(dialog()?.open).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('permite elegir dónde empieza el foco', () => {
    render(
      <Dialog open title="Borrar" onClose={() => {}}>
        <button type="button">Borrar</button>
        <button type="button" ref={initialFocus}>
          Cancelar
        </button>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Cancelar' }).hasAttribute('autofocus')).toBe(true);
  });
});
