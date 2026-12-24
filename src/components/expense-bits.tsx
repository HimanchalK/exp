import { useEffect, useRef, useState } from 'react';
import { BanknoteIcon, SmartphoneIcon } from 'lucide-react';
import { NepaliCalendar } from '../nepali/nepali-calendar';
import { formatAD, formatADShort, formatBS, formatTime, fromDate, toBS, toDate, todayISO } from '../lib/date/nepali-date';
import { formatNPR } from '../lib/money/npr';
import type { Expense, PaymentMethod } from '../lib/types';
import { dateError } from '../lib/validation/expense';
import { cx, FieldError, inputCls } from './ui';

export const METHOD = {
  online: { label: 'Online', hint: 'QR · wallet · card', Icon: SmartphoneIcon },
  offline: { label: 'Offline', hint: 'Cash · in person', Icon: BanknoteIcon },
} as const;

/** An amount that counts to its new value when it changes. */
export function RollingNPR({ paisa }: { paisa: number }) {
  const [shown, setShown] = useState(paisa);
  const from = useRef(paisa);
  useEffect(() => {
    const a = from.current;
    if (a === paisa) return;
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600;
    let t0 = 0;
    let raf = requestAnimationFrame(function tick(t) {
      t0 ||= t;
      const p = ms ? Math.min((t - t0) / ms, 1) : 1;
      from.current = p === 1 ? paisa : Math.round(a + (paisa - a) * (1 - (1 - p) ** 4));
      setShown(from.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [paisa]);
  return formatNPR(shown);
}

/** Payment method with icon + text (never color alone). */
export function MethodTag({ method, className }: { method: PaymentMethod; className?: string }) {
  const { label, Icon } = METHOD[method];
  return (
    <span className={cx('inline-flex items-center gap-1 text-xs text-muted', className)}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

function ExpenseRow({ e, no, isNew, onOpen }: { e: Expense; no: number; isNew: boolean; onOpen: (id: string) => void }) {
  return (
    <li className={cx('relative', isNew && 'write-in')}>
      <span aria-hidden className="entry-no top-3.5 font-serif text-sm text-muted">{no}</span>
      <button
        type="button"
        onClick={() => onOpen(e.id)}
        className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-surface-2 active:bg-surface-2"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{e.title}</p>
          <p className="mt-0.5 flex items-center gap-2">
            <MethodTag method={e.paymentMethod} />
            {e.time && <span className="text-xs text-muted tabular">{formatTime(e.time)}</span>}
          </p>
        </div>
        <p className="shrink-0 font-semibold tabular">{formatNPR(e.amountPaisa)}</p>
      </button>
    </li>
  );
}

/** With `live`, entries added after the first render are written in. */
export function ExpenseList({ items, onOpen, live }: { items: Expense[]; onOpen: (id: string) => void; live?: boolean }) {
  const [first] = useState(() => new Set(items.map((e) => e.id)));
  return <ul className="divide-y divide-border">{items.map((e, i) => <ExpenseRow key={e.id} e={e} no={items.length - i} isNew={!!live && !first.has(e.id)} onOpen={onOpen} />)}</ul>;
}

/** "Mangsir 13, 2083" + "November 29, 2026" */
export function DualDate({ iso, className, compact }: { iso: string; className?: string; compact?: boolean }) {
  const bs = formatBS(iso);
  return (
    <span className={className}>
      <span className="font-medium">{bs ?? 'BS date unavailable'}</span>
      <span className="text-muted">{compact ? ' · ' : <br />}{compact ? formatADShort(iso, true) : formatAD(iso)}</span>
    </span>
  );
}

/** Nepali calendar in a native popover, which (unlike a portal) still works inside our modal sheets. */
export function DateField({ id, label, value, onChange, error, min, max, optional }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string;
  min?: string; max?: string; optional?: boolean;
}) {
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const date = toDate(value);
  const msg = error ?? (value ? dateError(value) : undefined);
  const pick = (d?: Date) => { onChange(d ? fromDate(d) : ''); pop.current?.hidePopover(); };
  return (
    <div className="min-w-0">
      <label id={`${id}-label`} htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}{optional && <span className="text-muted font-normal"> (optional)</span>}</label>
      <button
        id={id}
        type="button"
        popoverTarget={`${id}-cal`}
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}`}
        aria-describedby={`${id}-ad ${id}-err`}
        className={cx(inputCls, 'flex items-center gap-2.5 text-left', msg && 'border-danger')}
      >
        <span aria-hidden className="flex size-6 shrink-0 flex-col overflow-hidden rounded border border-muted/50 text-xs leading-none font-semibold">
          <span className="h-1 bg-saturday" />
          <span className="grid flex-1 place-items-center">{toBS(value)?.day}</span>
        </span>
        <span className={cx('truncate', !value && 'text-muted')}>{value ? formatBS(value) ?? 'BS date unavailable' : 'Any date'}</span>
      </button>
      {value && <p id={`${id}-ad`} className="mt-1.5 text-sm text-muted" aria-live="polite">{formatAD(value)}</p>}
      <FieldError id={`${id}-err`} msg={msg} />
      <div ref={pop} id={`${id}-cal`} popover="auto" role="dialog" aria-labelledby={`${id}-label`} className="calendar-pop"
        onBeforeToggle={(e) => setOpen(e.newState === 'open')}>
        {open && (
          <NepaliCalendar
            mode="single"
            required
            autoFocus
            captionLayout="dropdown"
            today={toDate(todayISO())}
            defaultMonth={date}
            selected={date}
            onSelect={pick}
            disabled={[...(min ? [{ before: toDate(min)! }] : []), ...(max ? [{ after: toDate(max)! }] : [])]}
          />
        )}
        {open && optional && value && <button type="button" className="min-h-11 w-full border-t border-border text-sm font-medium" onClick={() => pick()}>Clear date</button>}
      </div>
    </div>
  );
}
