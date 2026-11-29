import type { PaymentMethod } from './types';

/** Small per-device conveniences. Never expense data. */
function get(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function set(key: string, v: string) {
  try { localStorage.setItem(key, v); } catch { /* storage unavailable */ }
}

export const getLastMethod = (): PaymentMethod => (get('exp-last-method') === 'online' ? 'online' : 'offline');
export const setLastMethod = (m: PaymentMethod) => set('exp-last-method', m);

export const getFlag = (k: string) => get(`exp-${k}`);
export const setFlag = (k: string, v: string) => set(`exp-${k}`, v);
