import { LIMITS, searchText } from '@bas/shared';
import type { SubmitEvent } from 'react';
import { useDraft } from '../hooks/useDraft.ts';
import { SearchIcon } from './icons.tsx';

interface SearchBoxProps {
  /** Lo que se está buscando. */
  value: string | null;
  onSearch: (text: string | null) => void;
}

/** Busca solo al dejar de escribir, con Enter o al salir del campo. */
export function SearchBox({ value, onSearch }: SearchBoxProps) {
  const { draft, setDraft, send } = useDraft({
    value,
    toDraft: (text) => text ?? '',
    toValue: searchText,
    onSend: onSearch,
  });

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    send();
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
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={send}
          className="min-h-button w-full rounded-pill border border-border-control bg-surface pr-4 pl-12"
        />
      </form>
    </search>
  );
}
