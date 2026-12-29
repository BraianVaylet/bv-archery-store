import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void) {
  window.addEventListener('online', notify);
  window.addEventListener('offline', notify);
  return () => {
    window.removeEventListener('online', notify);
    window.removeEventListener('offline', notify);
  };
}

/** `false` es seguro. `true` solo dice que hay una red, no que llegue a internet. */
export const useOnline = (): boolean => useSyncExternalStore(subscribe, () => navigator.onLine);
