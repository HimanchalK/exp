import { useEffect, useState } from 'react';
import { msUntilMidnight, todayISO } from './date/nepali-date';

/** Today's date in Asia/Kathmandu, recomputed at midnight and when the app returns to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      setToday(todayISO());
      clearTimeout(timer);
      timer = setTimeout(refresh, msUntilMidnight() + 500);
    };
    const onVis = () => document.visibilityState === 'visible' && refresh();
    refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return today;
}
