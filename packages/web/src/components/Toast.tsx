import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const VISIBLE_MS = 6000;

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast | null>(null);

/**
 * Confirmaciones breves. Lo que dicen también tiene que verse en la pantalla, porque se van solas.
 * Un error que haya que corregir no va acá.
 */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast necesita un ToastProvider');
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const show = useCallback<ShowToast>(
    (message) => setToast((previous) => ({ message, id: (previous?.id ?? 0) + 1 })),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-10 flex justify-center px-4"
      >
        {toast && (
          <p
            key={toast.id}
            className="rounded-card bg-text px-5 py-3 text-surface transition-opacity duration-200 starting:opacity-0"
          >
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
