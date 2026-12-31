import { useCallback, useSyncExternalStore } from 'react';

/** Para no montar algo que en esta pantalla no va. Si alcanza con esconderlo, mejor CSS. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => Boolean(matchMedia(query).matches));
}
