import { HistoryIcon, HouseIcon, PlusIcon, SettingsIcon, WifiOffIcon } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { navigate, type Route } from '../lib/route';
import { cx } from './ui';

const ITEMS: { to: Route; label: string; Icon: typeof HouseIcon }[] = [
  { to: '/', label: 'Home', Icon: HouseIcon },
  { to: '/history', label: 'History', Icon: HistoryIcon },
  { to: '/settings', label: 'Settings', Icon: SettingsIcon },
];

function NavLink({ to, label, Icon, active, vertical }: (typeof ITEMS)[number] & { active: boolean; vertical?: boolean }) {
  return (
    <a
      href={to}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); navigate(to); }}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'flex items-center rounded-xl transition',
        vertical ? 'min-h-11 gap-3 px-3 font-medium' : 'min-h-14 flex-1 flex-col justify-center gap-0.5 text-xs',
        active ? 'text-fg' : 'text-muted hover:text-fg',
        vertical && active && 'bg-surface-2',
      )}
    >
      <Icon className={cx('size-5', !vertical && active && 'text-accent')} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
      {label}
    </a>
  );
}

export function BottomNav({ route }: { route: Route }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg px-2">
        {ITEMS.map((i) => <NavLink key={i.to} {...i} active={route === i.to} />)}
      </div>
    </nav>
  );
}

export function SideNav({ route, onAdd }: { route: Route; onAdd: () => void }) {
  return (
    <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 border-r border-border p-4 md:flex">
      <p className="mb-4 px-3 text-xl font-semibold tracking-tight">Exp</p>
      <button type="button" onClick={onAdd} className="mb-3 flex min-h-11 items-center gap-2 rounded-xl bg-accent px-3 font-medium text-accent-fg hover:brightness-110">
        <PlusIcon className="size-5" aria-hidden />Add expense
      </button>
      {ITEMS.map((i) => <NavLink key={i.to} {...i} active={route === i.to} vertical />)}
    </nav>
  );
}

export function AddFab({ onAdd }: { onAdd: () => void }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label="Add expense"
      className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-2xl bg-accent text-accent-fg shadow-lg shadow-black/20 transition active:scale-95 md:hidden"
    >
      <PlusIcon className="size-6" aria-hidden />
    </button>
  );
}

const subscribe = (cb: () => void) => {
  addEventListener('online', cb);
  addEventListener('offline', cb);
  return () => { removeEventListener('online', cb); removeEventListener('offline', cb); };
};

/** Connectivity, deliberately never worded "Offline" (that's a payment method). */
export function ConnectionBadge() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  if (online) return null;
  return (
    <div role="status" className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs text-muted shadow">
      <WifiOffIcon className="size-3.5" aria-hidden />No connection · your data is safe
    </div>
  );
}
