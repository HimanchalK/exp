export type Theme = 'system' | 'light' | 'dark';
const KEY = 'exp-theme';
const mq = () => matchMedia('(prefers-color-scheme: dark)');

export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && mq().matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#54131a' : '#8d1a21');
}

export function setTheme(t: Theme) {
  try { localStorage.setItem(KEY, t); } catch { /* storage unavailable */ }
  applyTheme(t);
}

export function watchSystemTheme() {
  const m = mq();
  const on = () => getTheme() === 'system' && applyTheme('system');
  m.addEventListener('change', on);
  return () => m.removeEventListener('change', on);
}
