import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/** EXP-A6 */
const IDLE_MS = 300;

interface DraftOptions<Value, Draft> {
  /** Lo que está en la dirección. */
  value: Value;
  /** Cómo se ve en el campo. */
  toDraft: (value: Value) => Draft;
  /** Qué quiere decir lo escrito. */
  toValue: (draft: Draft) => Value;
  onSend: (value: Value) => void;
}

/**
 * Lo que se escribe en un campo que se manda solo al dejar de escribir. El campo sigue a la
 * dirección si cambió desde afuera, como con «Atrás»; si el cambio salió de acá, no: pisaría lo
 * que se siguió escribiendo.
 *
 * El reloj puede cumplirse en cualquier momento, también a mitad de un cambio de afuera. Lo que ya
 * se mandó no se manda de nuevo, aunque todavía no esté dibujado: el cambio puede haberlo sacado.
 */
export function useDraft<Value, Draft>({
  value,
  toDraft,
  toValue,
  onSend,
}: DraftOptions<Value, Draft>) {
  const { key } = useLocation();
  const [draft, setDraft] = useState(() => toDraft(value));
  const current = JSON.stringify(value);
  const sent = useRef(current);

  const send = (written: Draft) => {
    const next = toValue(written);
    if (JSON.stringify(next) === sent.current) return;
    sent.current = JSON.stringify(next);
    onSend(next);
  };
  const onIdle = useEffectEvent(send);
  const onNavigation = useEffectEvent(() => {
    if (current === sent.current) return;
    sent.current = current;
    setDraft(toDraft(value));
  });

  useEffect(() => {
    const timer = setTimeout(() => onIdle(draft), IDLE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  // Junto con el dibujo: con `useEffect`, el campo muestra un momento más lo de antes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: si lo mandado se deshizo antes de dibujarse, `current` no cambia
  useLayoutEffect(() => onNavigation(), [key]);

  return { draft, setDraft, send: () => send(draft) };
}
