import { parseSearch, type Search, searchEntries } from '@bas/shared';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';

/** La búsqueda vive en la dirección: se comparte, sobrevive a una recarga y «Atrás» la deshace. */
export function useSearch() {
  const [params, setParams] = useSearchParams();
  const search = useMemo(() => parseSearch((name) => params.getAll(name)), [params]);

  /**
   * Toca solo lo que recibe. Parte de la dirección y no de `search`: ahí la moneda puede venir
   * puesta por la regla de EXP-A9, y escribirla la dejaría elegida.
   */
  const change = (changes: Partial<Search>, { replace = false } = {}) => {
    const next = new URLSearchParams(params);
    for (const name of Object.keys(changes)) next.delete(name);
    for (const [name, value] of searchEntries(changes)) next.append(name, value);
    setParams(next, { replace, preventScrollReset: true });
  };

  const clear = () => setParams({}, { preventScrollReset: true });

  return { search, change, clear };
}
