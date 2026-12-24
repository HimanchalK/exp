import { addDays, formatBS, formatADShort, toBS, weekday } from '../lib/date/nepali-date';
import { daysBetween } from '../lib/date/diff';
import { formatNPR } from '../lib/money/npr';

/** One Nepali month as a wall calendar; the more spent on a day, the deeper its shade. */
export function Patro({ start, end, totals, onPick }: {
  start: string; end: string; totals: Map<string, number>; onPick: (iso: string) => void;
}) {
  const max = Math.max(...totals.values());
  const days = Array.from({ length: daysBetween(start, end) + 1 }, (_, i) => addDays(start, i));
  return (
    <div className="grid grid-cols-7 gap-1 pt-3 text-center text-sm tabular">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <span key={d} className={`pb-1 text-xs ${d === 'Sat' ? 'text-saturday' : 'text-muted'}`} aria-hidden>{d}</span>)}
      {days.map((iso, i) => {
        const spent = totals.get(iso);
        const style = {
          gridColumnStart: i === 0 ? weekday(iso) + 1 : undefined,
          // Square root keeps small days visible next to a rent day; the cap keeps the number readable.
          background: spent ? `color-mix(in srgb, var(--color-accent) ${Math.round(10 + 35 * Math.sqrt(spent / max))}%, transparent)` : undefined,
        };
        const n = toBS(iso)?.day;
        return spent ? (
          <button key={iso} type="button" style={style} onClick={() => onPick(iso)}
            aria-label={`${formatBS(iso)}, ${formatNPR(spent)}`} title={`${formatADShort(iso)} · ${formatNPR(spent)}`}
            className="h-11 rounded-lg font-semibold">{n}</button>
        ) : (
          <span key={iso} style={style} className="grid h-11 place-items-center text-muted">{n}</span>
        );
      })}
    </div>
  );
}
