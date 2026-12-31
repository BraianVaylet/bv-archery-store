import { parseSearch, type Search, searchEntries } from '@bas/shared';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';

/** La búsqueda vive en la dirección: se comparte, sobrevive a una recarga y «Atrás» la deshace. */
export function useSearch() {
  const [params, setParams] = useSearchParams();
  const { search: address, state } = useLocation();
  const search = useMemo(() => parseSearch((name) => params.getAll(name)), [params]);

  // Con el dedo, salir de un campo y tocar un botón pasan antes de que React vuelva a dibujar:
  // si el segundo cambio partiera de lo dibujado, borraría el primero.
  const latest = useRef(address);
  useLayoutEffect(() => {
    latest.current = address;
  }, [address]);

  /**
   * Toca solo lo que recibe. Parte de la dirección y no de `search`: ahí la moneda puede venir
   * puesta por la regla de EXP-A9, y escribirla la dejaría elegida.
   */
  const change = (changes: Partial<Search>, { replace = false } = {}) => {
    const next = new URLSearchParams(latest.current);
    for (const name of Object.keys(changes)) next.delete(name);
    for (const [name, value] of searchEntries(changes)) next.append(name, value);
    if (`${next}` === `${new URLSearchParams(latest.current)}`) return;
    latest.current = next.size > 0 ? `?${next}` : '';
    setParams(next, { replace, preventScrollReset: true, ...(replace && { state }) });
  };

  const clear = () => setParams({}, { preventScrollReset: true });

  return { search, change, clear, currentAddress: () => latest.current };
}
