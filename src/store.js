import { createContext, useContext } from 'react';

/*
  One app-wide state object S (same shape as the HTML version).
  Components call up(draft => { ...change draft... }, focusSelector?) to change it.
  up() works on a copy, so React always gets a new object and re-renders.
*/
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
