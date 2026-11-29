import { useSyncExternalStore } from 'react';

export type Route = '/' | '/history' | '/settings';
const ROUTES: Route[] = ['/', '/history', '/settings'];

const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  return () => window.removeEventListener('popstate', cb);
};
const current = (): Route => {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  return (ROUTES as string[]).includes(p) ? (p as Route) : '/';
};

export function useRoute() {
  return useSyncExternalStore(subscribe, current);
}

export function navigate(to: Route) {
  if (current() === to) return;
  history.pushState(null, '', to);
  dispatchEvent(new PopStateEvent('popstate'));
  scrollTo(0, 0);
}
