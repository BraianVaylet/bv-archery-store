import { LIMITS, searchText } from '@bas/shared';
import { type SubmitEvent, useEffect, useEffectEvent, useRef, useState } from 'react';
import { SearchIcon } from './icons.tsx';

/** EXP-A6 */
const IDLE_MS = 300;

interface SearchBoxProps {
  /** Lo que se está buscando. */
  value: string | null;
  onSearch: (text: string | null) => void;
}

/** Busca solo al dejar de escribir, con Enter o al salir del campo. */
export function SearchBox({ value, onSearch }: SearchBoxProps) {
  const [text, setText] = useState(value ?? '');
  const sent = useRef(value);

  const send = (written: string) => {
    const typed = searchText(written);
    if (typed === value) return;
    sent.current = typed;
    onSearch(typed);
  };
  const onIdle = useEffectEvent(send);

  useEffect(() => {
    const timer = setTimeout(() => onIdle(text), IDLE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  // La búsqueda cambió desde afuera, como con «Atrás». Lo que se mandó desde acá no vuelve al
  // campo: pisaría lo que se siguió escribiendo.
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value ?? '');
  }, [value]);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    send(text);
  };

  return (
    <search className="min-w-0 flex-1">
      <form onSubmit={submit} className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-text-muted">
          <SearchIcon />
        </span>
        <input
          type="search"
          aria-label="Buscar publicaciones"
          placeholder="Mira, flechas, Hoyt…"
          enterKeyHint="search"
          maxLength={LIMITS.search.queryMax}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => send(text)}
          className="min-h-button w-full rounded-pill border border-border-control bg-surface pr-4 pl-12"
        />
      </form>
    </search>
  );
}
