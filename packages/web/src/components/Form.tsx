import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { errorId } from './Field.tsx';

interface FormProps extends Omit<ComponentProps<'form'>, 'onSubmit' | 'noValidate'> {
  /** Lo que salió mal en el último envío, o `null`. Un objeto nuevo cada vez: así se vuelve a avisar. */
  errors: object | null;
  onSubmit: () => void;
}

/** Un formulario que, si falla, lleva al primer campo con error. */
export function Form({ errors, onSubmit, children, ...rest }: FormProps) {
  const ref = useRef<HTMLFormElement>(null);
  const [notice, setNotice] = useState({ text: '', id: 0 });

  useEffect(() => {
    const field = errors && ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!field) return;
    // Al recibir el foco, el lector lee el error del campo. Si ya lo tenía, hay que decírselo.
    const alreadyThere = document.activeElement === field;
    const text = document.getElementById(errorId(field.id))?.textContent ?? '';
    field.focus();
    setNotice(({ id }) => ({ text: alreadyThere ? text : '', id: id + 1 }));
  }, [errors]);

  return (
    <form
      {...rest}
      ref={ref}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {children}
      <div aria-live="polite" className="sr-only">
        <span key={notice.id}>{notice.text}</span>
      </div>
    </form>
  );
}
