import { useState } from 'react';
import { addDays, formatAD, formatBS } from '../lib/date/nepali-date';
import { formatNPR, sumPaisa } from '../lib/money/npr';
import type { Expense } from '../lib/types';

const COLORS = ['#e0502a', '#f6b93b', '#7b3fa0', '#1f9d8b', '#e0502a', '#2456b8', '#d81e5b'];
const FIELD = 170; // px of sky, from the page up, that kites use
const KNOT = 70; // % across, where the strings meet the ledger's cord

/** Where the kite strings are tied to the book. */
export function Cord() {
  return (
    <svg aria-hidden width="26" height="34" viewBox="0 0 26 34" className="absolute -top-1.5 -ml-4" style={{ left: `${KNOT}%` }}>
      <path d="M13 6C7 14 16 20 9 32M13 6c7 6 0 14 7 22" fill="none" stroke="#d9a53a" strokeWidth="2" strokeLinecap="round" />
      <circle cx="13" cy="6" r="4.5" fill="#f3c969" stroke="#a87a1f" />
    </svg>
  );
}

/** The last 7 days as Dashain kites: the more spent, the more string let out. Tap one for its day and amount. */
export function Changa({ today, expenses }: { today: string; expenses: Expense[] | undefined }) {
  const [picked, setPicked] = useState<string | null>(null);
  const days = COLORS.map((color, i) => {
    const date = addDays(today, i - 6);
    return { date, color, x: 8 + i * 14, spent: sumPaisa((expenses ?? []).filter((e) => e.date === date)) };
  });
  const max = Math.max(...days.map((d) => d.spent), 1);
  const kites = days.map((d) => {
    const level = Math.sqrt(d.spent / max); // square root keeps small days off the roofs
    return { ...d, bottom: 72 + level * 66, size: 11 + level * 10 };
  });
  const shown = kites.find((k) => k.date === picked && k.spent > 0);

  return (
    <div className="sky relative h-[calc(14.5rem+env(safe-area-inset-top))] overflow-hidden">
      <header className="relative mx-auto flex max-w-2xl items-baseline justify-between gap-3 px-5 pt-[calc(1.1rem+env(safe-area-inset-top))]">
        <h1 className="font-serif text-xl">{formatBS(today)}</h1>
        <p className="text-sm">{formatAD(today)}</p>
      </header>
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-2xl" style={{ height: FIELD }}>
        <svg aria-hidden viewBox={`0 0 100 ${FIELD}`} preserveAspectRatio="none" className="strings absolute size-full overflow-visible">
          {kites.map((k) => {
            const d = `M${k.x} ${FIELD - k.bottom + k.size}Q${k.x + (KNOT - k.x) * 0.25} ${FIELD - 24} ${KNOT} ${FIELD}`;
            // Browsers that support it glide the string along with its kite; others redraw it.
            return <path key={k.date} d={d} style={{ d: `path("${d}")`, opacity: k.spent ? 0.5 : 0 } as React.CSSProperties} vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        {kites.map((k, i) => k.spent > 0 && (
          <button key={k.date} type="button" className="kite" aria-pressed={picked === k.date}
            aria-label={`${formatBS(k.date)}, ${formatNPR(k.spent)}`}
            style={{ left: `${k.x}%`, bottom: k.bottom }}
            onClick={() => setPicked(picked === k.date ? null : k.date)}>
            <svg aria-hidden viewBox="-10 -12 20 40" style={{ width: k.size * 1.7, animationDelay: `${-i * 0.7}s` }} className="overflow-visible">
              <path d="M0-12 10 0 0 12-10 0Z" fill={k.color} />
              <path d="M0-12 10 0 0 0ZM0 12-10 0 0 0Z" fill="#fff" opacity=".32" />
              <path d="M0-12V12M-10 0H10" stroke="#12306b" strokeWidth=".5" />
              <path d="M0 12q4 4 0 8t0 7" fill="none" stroke={k.color} strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        ))}
      </div>
      <svg aria-hidden className="absolute inset-x-0 bottom-0 h-13 w-full">
        <pattern id="roofs" width="350" height="52" patternUnits="userSpaceOnUse">
          <path d="M0 52V18H26V8H64V22H98L112 8 126 22H150V28H204V14H238V24H262V12L280 2 298 12V24H322V16H350V52Z" className="roof" />
          <path d="M34 13h6v6h-6zM48 13h6v6h-6zM214 18h6v6h-6zM276 13h8v7h-8zM330 20h6v5h-6z" className="window" />
        </pattern>
        <rect width="100%" height="52" fill="url(#roofs)" />
      </svg>
      <p className="absolute inset-x-0 bottom-1.5 text-center text-xs text-[#fff3d6]" aria-live="polite">
        {shown ? <span key={shown.date} className="fade-in font-medium tabular">{formatBS(shown.date)} · {formatNPR(shown.spent)}</span>
          : expenses && !kites.some((k) => k.spent) ? 'No kites this week. Add an expense to fly one.'
          : 'This week: the more you spend, the higher it flies'}
      </p>
    </div>
  );
}
