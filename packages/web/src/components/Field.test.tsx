import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Field } from './Field.tsx';
import { Form } from './Form.tsx';

describe('Field', () => {
  it('la etiqueta y la ayuda quedan asociadas al campo', () => {
    render(
      <Field label="Título" help="Qué es, marca y modelo.">
        {(control) => <input {...control} />}
      </Field>,
    );
    screen.getByRole('textbox', { name: 'Título', description: 'Qué es, marca y modelo.' });
  });

  it('sin ayuda ni error no apunta a nada', () => {
    render(<Field label="Título">{(control) => <input {...control} />}</Field>);
    const input = screen.getByRole('textbox');
    expect(input.getAttribute('aria-describedby')).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });

  it.each([
    [12, 'Te quedan 12 caracteres.'],
    [1, 'Te queda 1 carácter.'],
    [0, 'Te quedan 0 caracteres.'],
    [-1, 'Sobra 1 carácter.'],
    [-3, 'Sobran 3 caracteres.'],
  ])('PUB-A6: con %i dice «%s»', (remaining, text) => {
    render(
      <Field label="Título" help="Qué es, marca y modelo." remaining={remaining}>
        {(control) => <input {...control} />}
      </Field>,
    );
    screen.getByRole('textbox', { description: `Qué es, marca y modelo. ${text}` });
  });

  it('FUN-A9: el error va debajo del campo y se lee con él', () => {
    render(
      <Field label="Título" help="Qué es, marca y modelo." error="Escribí al menos 5 caracteres.">
        {(control) => <input {...control} />}
      </Field>,
    );
    const input = screen.getByRole('textbox', {
      description: 'Escribí al menos 5 caracteres. Qué es, marca y modelo.',
    });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const error = screen.getByText('Escribí al menos 5 caracteres.');
    expect(input.compareDocumentPosition(error)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('sirve igual para un texto largo y para una lista', () => {
    render(
      <>
        <Field label="Descripción">{(control) => <textarea {...control} />}</Field>
        <Field label="Provincia">
          {(control) => (
            <select {...control}>
              <option>Mendoza</option>
            </select>
          )}
        </Field>
      </>,
    );
    screen.getByRole('textbox', { name: 'Descripción' });
    screen.getByRole('combobox', { name: 'Provincia' });
  });
});

function Screen() {
  const [errors, setErrors] = useState<{ email?: string; password?: string } | null>(null);
  const submit = () =>
    setErrors({ email: 'Escribí un correo válido.', password: 'Escribí tu contraseña.' });
  return (
    <Form errors={errors} onSubmit={submit} aria-label="Ingresar">
      <Field label="Correo" error={errors?.email}>
        {(control) => <input {...control} type="email" />}
      </Field>
      <Field label="Contraseña" error={errors?.password}>
        {(control) => <input {...control} type="password" />}
      </Field>
      <button type="submit">Ingresar</button>
    </Form>
  );
}

describe('Form', () => {
  const announced = () => document.querySelector('[aria-live="polite"]');

  it('FUN-A9: al enviar con errores el foco va al primero', async () => {
    render(<Screen />);
    await userEvent.click(screen.getByRole('button'));
    expect(document.activeElement).toBe(screen.getByLabelText('Correo'));
    expect(announced()?.textContent).toBe('');
  });

  it('FUN-A9: si el foco ya estaba ahí, el error se anuncia, cada vez', async () => {
    render(<Screen />);
    await userEvent.type(screen.getByLabelText('Correo'), 'a{Enter}');
    expect(announced()?.textContent).toBe('Escribí un correo válido.');
    const first = announced()?.firstChild;

    await userEvent.keyboard('{Enter}');
    expect(announced()?.textContent).toBe('Escribí un correo válido.');
    expect(announced()?.firstChild).not.toBe(first);
  });

  it('los mensajes los pone la app y no el navegador', () => {
    render(<Screen />);
    expect((screen.getByRole('form') as HTMLFormElement).noValidate).toBe(true);
  });
});
