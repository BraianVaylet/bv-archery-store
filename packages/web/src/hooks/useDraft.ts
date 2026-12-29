import { useEffect, useEffectEvent, useRef, useState } from 'react';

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
 */
export function useDraft<Value, Draft>({
  value,
  toDraft,
  toValue,
  onSend,
}: DraftOptions<Value, Draft>) {
  const [draft, setDraft] = useState(() => toDraft(value));
  const current = JSON.stringify(value);
  const sent = useRef(current);

  const send = (written: Draft) => {
    const next = toValue(written);
    if (JSON.stringify(next) === current) return;
    sent.current = JSON.stringify(next);
    onSend(next);
  };
  const onIdle = useEffectEvent(send);
  const onOutsideChange = useEffectEvent(() => setDraft(toDraft(value)));

  useEffect(() => {
    const timer = setTimeout(() => onIdle(draft), IDLE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    if (current === sent.current) return;
    sent.current = current;
    onOutsideChange();
  }, [current]);

  return { draft, setDraft, send: () => send(draft) };
}
