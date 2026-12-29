import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button.tsx';

function Publish({ send }: { send: () => void }) {
  const [pending, setPending] = useState(false);
  const publish = () => {
    send();
    setPending(true);
  };
  return (
    <Button pending={pending} onClick={publish}>
      Publicar
    </Button>
  );
}

describe('Button', () => {
  it('FUN-A15: responde a Enter y a la barra espaciadora', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Publicar</Button>);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('FUN-A7: en curso lo dice y no repite la acción', async () => {
    const onClick = vi.fn();
    render(
      <Button pending onClick={onClick}>
        Publicar
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Publicar, en curso' });
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('FUN-A7: en curso conserva el foco', async () => {
    const { rerender } = render(<Button>Publicar</Button>);
    await userEvent.tab();
    rerender(<Button pending>Publicar</Button>);
    expect(document.activeElement).toBe(screen.getByRole('button'));
  });

  it('FUN-A7: un doble toque la dispara una vez', async () => {
    const send = vi.fn();
    render(<Publish send={send} />);
    await userEvent.dblClick(screen.getByRole('button'));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('FUN-A7: en curso no se puede enviar el formulario, tampoco con Enter en un campo', async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    const form = (pending: boolean) => (
      <form onSubmit={onSubmit}>
        <input aria-label="Correo" />
        <Button type="submit" pending={pending}>
          Ingresar
        </Button>
      </form>
    );
    const { rerender } = render(form(true));
    await userEvent.type(screen.getByRole('textbox'), 'a{Enter}');
    await userEvent.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(form(false));
    await userEvent.type(screen.getByRole('textbox'), '{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('no envía un formulario si no se le pide', async () => {
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Button>Cancelar</Button>
      </form>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
