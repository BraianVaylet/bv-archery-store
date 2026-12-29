import { type ReactNode, useEffect, useId, useRef } from 'react';

interface DialogProps {
  open: boolean;
  title: string;
  /** La persona lo cerró con Escape o con el gesto de volver. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Dónde empieza el foco: `<Button ref={initialFocus}>`. En una confirmación, la opción segura.
 * El `autoFocus` de React no sirve acá: enfoca antes de que el diálogo se abra.
 */
export const initialFocus = (element: HTMLElement | null) => {
  element?.setAttribute('autofocus', '');
};

/** `showModal` ya encierra el foco, atiende Escape y, al cerrar, lo devuelve a donde estaba. */
export function Dialog({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => open && onClose()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-phone overflow-auto rounded-dialog bg-surface p-6 text-text backdrop:bg-text/60"
    >
      {open && (
        <div className="flex flex-col gap-4">
          <h2 id={titleId} className="font-bold font-display text-heading">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
