import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { nowTime } from '../lib/date/nepali-date';
import { addExpense, recentExpenses, updateExpense } from '../lib/db/expenses';
import { friendlyError } from '../lib/errors';
import { formatNPR, paisaToPlain, parseAmount } from '../lib/money/npr';
import { getLastMethod, setLastMethod } from '../lib/prefs';
import { suggestExpenses } from '../lib/search';
import type { Expense, PaymentMethod } from '../lib/types';
import { MAX_TITLE, validateExpenseInput, type FieldErrors } from '../lib/validation/expense';
import { DateField, METHOD } from './expense-bits';
import { Button, cx, FieldError, inputCls, useToast } from './ui';
import { requestPersistence } from '../lib/persist';

export function ExpenseForm({ existing, today, onDone }: { existing?: Expense; today: string; onDone: () => void }) {
  const toast = useToast();
  const [amount, setAmount] = useState(existing ? paisaToPlain(existing.amountPaisa) : '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [method, setMethod] = useState<PaymentMethod>(existing?.paymentMethod ?? getLastMethod);
  const [date, setDate] = useState(existing?.date ?? today);
  const [time, setTime] = useState(existing ? existing.time ?? '' : nowTime());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const recent = useLiveQuery(() => (existing ? [] : recentExpenses()), [existing]);
  const suggestions = suggestExpenses(recent ?? [], title);
  const [filled, setFilled] = useState(''); // amount set by a suggestion, so another one may replace it
  const canFill = !amount.trim() || amount === filled;

  function applySuggestion(e: Expense) {
    setTitle(e.title);
    setMethod(e.paymentMethod);
    if (canFill) {
      const plain = paisaToPlain(e.amountPaisa);
      setAmount(plain);
      setFilled(plain);
    }
    setErrors({});
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return; // double-submit guard
    const amt = parseAmount(amount);
    const input = { title, amountPaisa: amt.ok ? amt.paisa : NaN, paymentMethod: method, date, time: time || undefined };
    const errs = validateExpenseInput(input);
    if (!amt.ok) errs.amount = amt.error;
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) {
      const first = (['amount', 'title', 'date', 'time'] as const).find((k) => errs[k]);
      if (first) document.getElementById(`f-${first}`)?.focus();
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      if (existing) await updateExpense(existing.id, input);
      else await addExpense(input);
      setLastMethod(method);
      void requestPersistence();
      toast({ kind: 'success', text: existing ? 'Changes saved' : 'Expense saved' });
      onDone();
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label htmlFor="f-amount" className="mb-1.5 block text-sm font-medium">Amount</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-lg text-muted">Rs.</span>
          <input
            id="f-amount"
            data-autofocus
            inputMode="decimal"
            enterKeyHint="next"
            autoComplete="off"
            placeholder="0.00"
            className={cx(inputCls, 'min-h-14 pl-12 text-2xl font-semibold tabular')}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('f-title')?.focus(); } }}
            aria-invalid={!!errors.amount}
            aria-describedby="f-amount-err"
          />
        </div>
        <FieldError id="f-amount-err" msg={errors.amount} />
      </div>

      <div>
        <label htmlFor="f-title" className="mb-1.5 block text-sm font-medium">Title</label>
        <input
          id="f-title"
          placeholder="Lunch"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={MAX_TITLE}
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={!!errors.title}
          aria-describedby="f-title-err"
        />
        <FieldError id="f-title-err" msg={errors.title} />
        {suggestions.length > 0 && (
          <div role="group" aria-label="Suggestions" className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            {suggestions.map((e) => (
              <button key={e.id} type="button" onClick={() => applySuggestion(e)}
                className="flex min-h-11 max-w-60 shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-sm transition active:brightness-95">
                <span className="truncate">{e.title}</span>
                {canFill && <span className="shrink-0 text-muted tabular">{formatNPR(e.amountPaisa)}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Payment method</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
          {(['online', 'offline'] as const).map((m) => {
            const { label, hint, Icon } = METHOD[m];
            const on = method === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setMethod(m)}
                className={cx(
                  'flex min-h-16 items-center gap-3 rounded-xl border px-3 text-left transition',
                  on ? 'border-accent bg-accent/10 ring-1 ring-accent' : 'border-border hover:bg-surface-2',
                )}
              >
                <Icon className={cx('size-5 shrink-0', on ? 'text-accent' : 'text-muted')} aria-hidden />
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-xs text-muted">{hint}</span>
                </span>
              </button>
            );
          })}
        </div>
        <FieldError id="f-method-err" msg={errors.paymentMethod} />
      </fieldset>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <DateField id="f-date" label="Date" value={date} onChange={setDate} error={errors.date} />
        <div>
          <label htmlFor="f-time" className="mb-1.5 block text-sm font-medium">Time <span className="font-normal text-muted">(optional)</span></label>
          <input id="f-time" type="time" className={cx(inputCls, 'w-36!')} value={time} onChange={(e) => setTime(e.target.value)}
            aria-invalid={!!errors.time} aria-describedby="f-time-err" />
          {time && <button type="button" className="mt-1.5 block text-sm text-muted underline underline-offset-2" onClick={() => setTime('')}>Clear time</button>}
          <FieldError id="f-time-err" msg={errors.time} />
        </div>
      </div>

      {formError && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}

      <Button type="submit" variant="primary" className="w-full min-h-12 text-base" disabled={saving}>
        {saving ? 'Saving…' : existing ? 'Save changes' : 'Save expense'}
      </Button>
    </form>
  );
}
