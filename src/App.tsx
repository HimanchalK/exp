import { Component, useEffect, type ReactNode } from 'react';
import { ExpenseSheetsProvider, useSheets } from './components/ExpenseSheets';
import { BottomNav, ConnectionBadge, SideNav } from './components/Nav';
import { UpdatePrompt } from './components/PwaPrompts';
import { ToastProvider } from './components/ui';
import { useRoute } from './lib/route';
import { watchSystemTheme } from './lib/theme';
import { useToday } from './lib/useToday';
import { History } from './screens/History';
import { Home } from './screens/Home';
import { Settings } from './screens/Settings';

function Shell() {
  const route = useRoute();
  const today = useToday();
  const { openAdd } = useSheets();
  useEffect(watchSystemTheme, []);
  useEffect(() => {
    document.title = route === '/' ? 'Exp · Nepali expense tracker' : `${route === '/history' ? 'History' : 'Settings'} · Exp`;
  }, [route]);

  return (
    <div className="flex min-h-dvh">
      <SideNav route={route} onAdd={openAdd} />
      <div className="relative isolate min-w-0 flex-1">
      <div aria-hidden className="backdrop absolute inset-x-0 top-0 -z-20" />
      <main className="mx-auto w-full max-w-2xl px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pb-12">
        {route === '/' ? <Home today={today} /> : route === '/history' ? <History /> : <Settings today={today} />}
        <footer className="mt-8 text-center text-xs text-muted">
          Built by{' '}
          <a href="https://himanchalk.com.np" target="_blank" rel="author noopener" className="inline-block py-2 underline">Himanchal Khatiwada</a>
        </footer>
      </main>
      </div>
      <ConnectionBadge />
      <UpdatePrompt />
      <BottomNav route={route} onAdd={openAdd} />
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md p-6 pt-16 text-center">
        <h1 className="font-serif text-2xl">Exp couldn’t open its storage</h1>
        <p className="mt-2 text-muted">
          This browser may be blocking local storage (for example in private mode), or storage is full. Your saved
          expenses are not deleted by this message.
        </p>
        <button className="mt-6 min-h-11 rounded-xl bg-accent px-4 font-medium text-accent-fg" onClick={() => location.reload()}>Try again</button>
      </div>
    );
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ExpenseSheetsProvider>
          <Shell />
        </ExpenseSheetsProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
