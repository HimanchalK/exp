import { useMemo, useState } from 'react';
import { daysBetween } from '../lib/date/diff';
import { addDays } from '../lib/date/nepali-date';
import { getFlag, setFlag } from '../lib/prefs';
import { buildRidge } from '../lib/ridge';
import { setTheme } from '../lib/theme';
import type { Expense } from '../lib/types';

const RIDGE_PX = 112;
const STARS = [[6, 30], [14, 62], [23, 22], [31, 88], [38, 48], [47, 18], [55, 74], [63, 36], [71, 92], [78, 26], [86, 58], [94, 40]];

/**
 * The month as a Himalayan skyline: each day's spending is a peak, and the sun (or moon) rests over today.
 * At night every expense from today lights a window in the hills. The numbers are all in text below.
 */
export function Sky({ start, end, today, expenses }: { start: string; end: string; today: string; expenses: Expense[] }) {
  const [hint, setHint] = useState(() => !getFlag('sky-tapped'));
  const ridge = useMemo(() => {
    const totals = new Map<string, number>();
    for (const e of expenses) totals.set(e.date, (totals.get(e.date) ?? 0) + e.amountPaisa);
    return buildRidge(Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => totals.get(addDays(start, i)) ?? 0));
  }, [start, end, expenses]);
  const k = daysBetween(start, today) * 2 + 1;
  const x = (k / (ridge.heights.length - 1)) * 100;
  const spot = {
    left: `clamp(2rem, ${x}%, 100% - 2rem)`,
    bottom: Math.max((ridge.heights[k] / 100) * RIDGE_PX + 2, 62), // never lower than the far range,
  };
  const windows = Math.min(expenses.filter((e) => e.date === today).length, 12);
  // Browsers that support it morph the mountain when an expense is saved; others just redraw it.
  const d = (path: string) => ({ d: path, style: { d: `path("${path}")` } as React.CSSProperties });

  function toggle() {
    setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
    setFlag('sky-tapped', '1');
    setHint(false);
  }

  return (
    <div className="sky absolute inset-x-0 top-0 overflow-hidden">
      <div aria-hidden className="night absolute inset-0">
        {STARS.map(([l, t]) => <i key={l} className="absolute size-0.5 rounded-full bg-white/80" style={{ left: `${l}%`, top: t }} />)}
      </div>
      <span aria-hidden className="orb sun" style={spot} />
      <span aria-hidden className="orb moon" style={spot} />
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="ridge absolute inset-x-0 bottom-0 w-full" style={{ height: RIDGE_PX }}>
        <defs>
          <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
            <stop style={{ stopColor: 'var(--rock)' }} />
            <stop offset="1" style={{ stopColor: 'var(--haze)' }} />
          </linearGradient>
        </defs>
        <path d="M0 62 8 52 15 58 24 44 33 55 41 47 50 60 58 46 67 34 75 45 84 38 92 50 100 44V100H0Z" fill="var(--far)" />
        <path {...d(ridge.rock)} fill="url(#rock)" />
        <path {...d(ridge.snow)} fill="var(--snow)" />
        <path d={ridge.shade} fill="var(--shade)" />
        <path {...d(ridge.line)} fill="none" stroke="var(--ridge-line)" strokeWidth="1.25" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M0 86C12 79 22 81 36 86S64 90 76 86 94 80 100 85V100H0Z" fill="var(--hill)" />
      </svg>
      <div aria-hidden className="night absolute inset-x-0 bottom-0 h-3">
        {Array.from({ length: windows }, (_, i) => (
          <i key={i} className="absolute h-[3px] w-[2.5px] bg-[#fbbf6b]" style={{ left: `${12 + ((i * 37) % 78)}%`, bottom: 4 + ((i * 5) % 6) }} />
        ))}
      </div>
      <button type="button" onClick={toggle} aria-label="Switch between day and night" className="orb-hit" style={spot}>
        {hint && (
          <span aria-hidden className={`try-me ${x > 50 ? 'right-12' : 'left-12'}`}>
            <svg width="65" height="24" viewBox="0 0 65 24" fill="currentColor"><path d="M2.9 15.7Q2.9 16.1 3.3 16.1Q4.1 16.1 5.2 15.6Q6.2 15.2 6.4 15.2Q6.7 15.2 6.7 15.6Q6.7 16.2 5.5 16.9Q4.3 17.7 3.4 17.7Q2.4 17.7 1.8 17.2Q1.1 16.6 1.1 16.1Q1.1 15.5 1.4 14.7Q1.6 13.8 2 12.4Q2.5 10.9 2.8 10Q1.8 10.2 1.5 10.2Q1.2 10.2 0.9 9.9Q0.6 9.5 0.6 9.2Q0.6 8.8 3.2 8.3Q3.5 6.7 3.5 5.4Q3.5 4.8 3.9 4.8Q4.3 4.8 4.8 5.2Q5.3 5.6 5.3 6.2Q5.3 6.7 4.9 8.1Q6.1 8 6.7 8Q7.9 8 7.9 8.5Q7.9 8.8 7.3 9Q6.6 9.2 4.6 9.6Q4.1 11.2 3.5 13.2Q2.9 15.3 2.9 15.7ZM9.6 10.2 9.5 8.7Q9.5 7.8 9.9 7.8Q10.3 7.8 10.7 8.3Q11 8.8 11 9.4Q11 10.1 11 10.4Q12.7 7.8 14.3 7.8Q15.3 7.8 15.3 8.3Q15.3 8.5 15 8.7Q14.8 8.9 14.3 9.2Q13.3 9.6 12.6 10.6Q11.8 11.5 11.4 12.7Q10.9 13.9 10.6 14.8Q10.4 15.6 10.2 16Q10.1 16.5 9.9 16.9Q9.6 17.7 9.2 17.7Q8.8 17.7 8.6 17.4Q8.4 17 8.4 16.6Q8.4 16.2 8.7 15.1Q9.6 12.6 9.6 10.2ZM23.9 9.3Q23.9 9.7 23 12Q22.2 14.3 21.9 15.2Q21.6 16 21.1 17.4Q20.7 18.7 20.2 20Q19.2 22.9 17.2 22.9Q16.1 22.9 15 22.2Q14 21.5 14 20.8Q14 20.5 14.2 20.2Q14.5 19.8 14.7 19.8Q14.8 19.8 15.2 20.3Q16.4 21.6 17.2 21.6Q17.8 21.6 18.3 20.5Q18.8 19.4 19.3 18Q19.7 16.7 19.8 16.5Q19.8 16.4 19.9 16.2Q20 15.9 20 15.8Q18.6 17.7 17.2 17.7Q16.4 17.7 15.7 16.9Q15 16.1 15 15.1Q15 14 15.5 12.2Q16 10.4 16.7 9.1Q17.4 7.8 17.9 7.8Q18.2 7.8 18.5 8.1Q18.8 8.4 18.8 8.8Q18.8 9.1 18.3 10.2Q16.7 13.5 16.7 15.4Q16.7 15.7 16.9 15.9Q17.1 16.1 17.4 16.1Q18.1 16.1 19.1 14.8Q20.1 13.5 20.9 11.8Q21.6 10.3 22.4 8Q22.5 7.8 22.8 7.8Q23.1 7.8 23.5 8.2Q23.9 8.7 23.9 9.3ZM45.3 7.8Q45.9 7.8 46.4 8.6Q46.9 9.4 46.9 10.5Q46.9 11.5 46.5 13.2Q46.1 14.9 45.5 16.3Q44.9 17.7 44.3 17.7Q43.9 17.7 43.9 17.1Q43.9 16.6 44.5 14.5Q45.2 12.3 45.2 11Q45.2 9.8 44.8 9.8Q44.3 9.8 43.7 10.6Q43 11.5 42.3 12.8Q41.6 14 41.5 14.1Q41.4 14.2 41.4 14.3Q41.3 14.5 41.2 14.7Q41 14.9 40.6 15.8Q40.1 16.7 39.8 17.2Q39.5 17.7 39.2 17.7Q39 17.7 38.7 17.4Q38.4 17 38.4 16.8Q38.4 16.5 38.7 15.6Q39.8 13 39.8 10.8Q39.8 10.3 39.6 10.1Q39.4 9.8 39.2 9.8Q39 9.8 38.7 9.9Q38.5 10.1 38.1 10.6Q37.8 11.1 37.5 11.6Q37.2 12 36.6 12.9Q36.1 13.9 35.8 14.3Q35.5 14.8 35.1 15.3Q34.7 15.9 34.5 16.3Q34.3 16.6 34 17Q33.5 17.7 33.2 17.7Q33 17.7 32.6 17.2Q32.2 16.8 32.2 16.6Q32.2 16.3 32.3 16Q32.4 15.7 32.5 15.3Q32.5 15 32.7 14.4Q32.9 13.8 33.2 12.9Q33.4 12.1 33.5 10.6Q33.7 9.1 33.7 8.4Q33.8 7.7 34.1 7.7Q34.5 7.7 35 8.2Q35.4 8.6 35.4 9.1Q35.4 10.8 34.1 14.9Q36.3 10.7 36.9 9.9Q37.5 9.1 37.9 8.6Q38.7 7.8 39.5 7.8Q39.9 7.8 40.6 8.6Q41.3 9.4 41.3 10.3Q41.3 11.1 41 12.4Q43.4 7.8 45.3 7.8ZM49.9 13.2Q49.6 14.1 49.6 14.8Q49.6 15.4 50 15.8Q50.5 16.2 51.5 16.2Q52.5 16.2 53.5 15.8Q54.6 15.5 54.7 15.5Q55.2 15.5 55.2 15.9Q55.2 16.4 54 17.1Q52.7 17.7 51.6 17.7Q50 17.7 49 16.8Q48.1 15.8 48.1 14.4Q48.1 13 48.8 11.4Q49.6 9.9 50.8 8.8Q52 7.8 53.2 7.8Q54.3 7.8 55.3 8.9Q56.3 10 56.3 11.1Q56.3 12.2 55.1 12.8Q54 13.5 52.5 13.5Q51.1 13.5 49.9 13.2ZM53.3 9.4Q52.5 9.4 51.7 10.1Q50.9 10.9 50.4 12Q51.2 12.2 52.2 12.2Q53.2 12.2 54 11.9Q54.7 11.6 54.7 11Q54.7 10.5 54.2 9.9Q53.7 9.4 53.3 9.4ZM60.4 17.6Q60.4 17.7 60.2 17.9Q60 18.1 59.8 18.1Q59.3 18.1 58.7 17.4Q58 16.8 58 16.4Q58 16 58.4 15.6Q58.7 15.1 59.1 15.1Q59.4 15.1 59.9 16.1Q60.4 17.1 60.4 17.6ZM61 1.8Q61.3 1.8 62 2.3Q62.7 2.8 62.7 3Q62.7 4.7 61.8 9Q60.9 13.3 60.4 13.3Q60.1 13.3 59.8 13Q59.5 12.6 59.5 12.3Q59.5 12.2 59.8 10.8Q60 9.5 60.3 7.1Q60.6 4.7 60.6 2.3Q60.6 1.8 61 1.8Z" /></svg>
          </span>
        )}
      </button>
    </div>
  );
}
