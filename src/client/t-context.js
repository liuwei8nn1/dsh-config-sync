import { createContext, useContext } from 'react';

// Translation function provided by the root SyncPanel (bound to locale NS).
export const TCtx = createContext(null);

export function useT() {
  const t = useContext(TCtx);
  return typeof t === 'function' ? t : (key) => key;
}
