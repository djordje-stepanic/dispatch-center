import { useSyncExternalStore } from 'react';

// For a layout that changes in markup, not only in CSS. Re-renders when the query flips,
// e.g. when a phone turns sideways.
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);

      list.addEventListener('change', onChange);

      return () => {
        list.removeEventListener('change', onChange);
      };
    },
    () => matchMedia(query).matches,
  );
}
