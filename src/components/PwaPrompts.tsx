import { useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useSheets } from './ExpenseSheets';
import { useToast } from './ui';

/**
 * Shows "Update available" only when no expense form is open, and only reloads when the user taps it.
 * A waiting worker otherwise activates on the next launch.
 */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for updates hourly and when the app comes back to the foreground.
      if (!reg) return;
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update().catch(() => {}));
    },
  });
  const { isFormOpen } = useSheets();
  const toast = useToast();
  const shown = useRef(false);

  useEffect(() => {
    if (!needRefresh || isFormOpen || shown.current) return;
    shown.current = true;
    toast({ kind: 'info', text: 'Update available', action: { label: 'Reload', run: () => updateServiceWorker(true) } });
  }, [needRefresh, isFormOpen, toast, updateServiceWorker]);

  return null;
}
