import { BanknoteIcon, SmartphoneIcon } from 'lucide-react';
import { formatAD, formatBS, formatTime, MAX_AD, MIN_AD } from '../lib/date/nepali-date';
import { formatNPR } from '../lib/money/npr';
import type { Expense, PaymentMethod } from '../lib/types';
import { dateError } from '../lib/validation/expense';
import { cx, FieldError, inputCls } from './ui';

export const METHOD = {
  online: { label: 'Online', hint: 'QR · wallet · card', Icon: SmartphoneIcon },
  offline: { label: 'Offline', hint: 'Cash · in person', Icon: BanknoteIcon },
} as const;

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

function ExpenseRow({ e, onOpen }: { e: Expense; onOpen: (id: string) => void }) {
  return (
    <li>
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

export function ExpenseList({ items, onOpen }: { items: Expense[]; onOpen: (id: string) => void }) {
  return <ul className="divide-y divide-border">{items.map((e) => <ExpenseRow key={e.id} e={e} onOpen={onOpen} />)}</ul>;
}

/** "Mangsir 13, 2083" + "November 29, 2026" */
export function DualDate({ iso, className, compact }: { iso: string; className?: string; compact?: boolean }) {
  const bs = formatBS(iso);
  return (
    <span className={className}>
      <span className="font-medium">{bs ?? 'BS date unavailable'}</span>
      <span className="text-muted">{compact ? ' · ' : <br />}{formatAD(iso)}</span>
    </span>
  );
}

/** Native AD date picker with live BS preview underneath. */
export function DateField({ id, label, value, onChange, error, min, max, optional }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string;
  min?: string; max?: string; optional?: boolean;
}) {
  const rangeErr = value ? dateError(value) : undefined;
  const bs = value && !rangeErr ? formatBS(value) : null;
  const msg = error ?? rangeErr;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}{optional && <span className="text-muted font-normal"> (optional)</span>}</label>
      <input
        id={id}
        type="date"
        className={inputCls}
        value={value}
        min={min ?? MIN_AD}
        max={max ?? MAX_AD}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!msg}
        aria-describedby={`${id}-bs ${id}-err`}
      />
      <p id={`${id}-bs`} className="mt-1.5 text-sm text-muted" aria-live="polite">
        {bs ? <><span className="sr-only">Nepali date: </span><span className="font-medium text-fg">{bs}</span></> : value ? null : optional ? 'Any date' : ''}
      </p>
      <FieldError id={`${id}-err`} msg={msg} />
    </div>
  );
}
