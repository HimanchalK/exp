import { useDeferredValue, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronDownIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from 'lucide-react';
import { useSheets } from '../components/ExpenseSheets';
import { Khata } from '../components/Khata';
import { Patro } from '../components/Patro';
import { DateField, DualDate, ExpenseList } from '../components/expense-bits';
import { Button, Card, cx, inputCls, Segmented } from '../components/ui';
import { bsMonthRange } from '../lib/date/nepali-date';
import { allExpenses } from '../lib/db/expenses';
import { formatNPR } from '../lib/money/npr';
import { applyFilters, EMPTY_FILTERS, type Filters } from '../lib/search';
import type { Expense } from '../lib/types';

const PAGE = 100;

function goToDay(iso: string) {
  const el = document.getElementById(`day-${iso}`);
  el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  el?.focus({ preventScroll: true });
}

export function History() {
  const { openView, openAdd } = useSheets();
  const all = useLiveQuery(allExpenses);
  const [f, setF] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(f.q);
  const rangeErr = f.start && f.end && f.end < f.start ? 'End date can’t be before start date.' : undefined;
  const active = f.start || f.end || f.method !== 'all';

  const months = useMemo(() => {
    if (!all || rangeErr) return [];
    const months: { label: string; start: string; end: string; total: number; count: number; totals: Map<string, number>; days: { date: string; items: Expense[] }[] }[] = [];
    for (const e of applyFilters(all, { ...f, q })) {
      let m = months[months.length - 1];
      let d = m?.days[m.days.length - 1];
      if (d?.date !== e.date) {
        if (!m || e.date < m.start) {
          const range = bsMonthRange(e.date) ?? { label: 'BS date unavailable', start: e.date, end: e.date };
          months.push((m = { ...range, total: 0, count: 0, totals: new Map(), days: [] }));
        }
        m.days.push((d = { date: e.date, items: [] }));
      }
      d.items.push(e);
      m.total += e.amountPaisa;
      m.count++;
      m.totals.set(e.date, (m.totals.get(e.date) ?? 0) + e.amountPaisa);
    }
    return months;
  }, [all, f, q, rangeErr]);
  const count = months.reduce((n, m) => n + m.count, 0);
  // Draw whole months until the page is full; drawing every row freezes phones after a few thousand expenses.
  let rows = 0;
  const visible = months.filter((m) => { const show = rows < limit; rows += m.count; return show; });
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <Khata title="History" ruled>
    <div className="space-y-4">

      <div className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            aria-label="Search by title"
            placeholder="Search by title"
            className={cx(inputCls, 'pl-10')}
            value={f.q}
            onChange={(e) => set('q', e.target.value)}
          />
        </div>
        <Button
          aria-expanded={showFilters}
          aria-controls="filters"
          onClick={() => setShowFilters((s) => !s)}
          className={cx('min-h-12 relative', active && 'ring-1 ring-accent')}
        >
          <SlidersHorizontalIcon className="size-4" aria-hidden />
          <span className="sr-only sm:not-sr-only">Filters</span>
          {active && <span className="absolute top-2 right-2 size-2 rounded-full bg-accent" aria-label="Filters active" />}
        </Button>
      </div>

      {showFilters && (
        <Card id="filters" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <DateField id="h-start" label="From" optional value={f.start} onChange={(v) => set('start', v)} />
            <DateField id="h-end" label="To" optional value={f.end} onChange={(v) => set('end', v)} error={rangeErr} min={f.start || undefined} />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium" id="h-method">Payment method</p>
            <Segmented label="Payment method filter" value={f.method} onChange={(v) => set('method', v)}
              options={[{ value: 'all', label: 'All' }, { value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }]} />
          </div>
          <Button variant="ghost" onClick={() => setF((x) => ({ ...EMPTY_FILTERS, q: x.q }))} disabled={!active}>
            <XIcon className="size-4" aria-hidden />Reset filters
          </Button>
        </Card>
      )}

      {all === undefined ? null : all.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="font-medium">No expenses yet</p>
          <p className="mb-4 text-sm text-muted">Everything you record will show up here.</p>
          <Button variant="primary" onClick={openAdd}>Add your first expense</Button>
        </Card>
      ) : count === 0 ? (
        <Card className="py-8 text-center">
          <p className="font-medium">No matching expenses</p>
          <p className="mb-4 text-sm text-muted">Try a different search or date range.</p>
          <Button onClick={() => setF(EMPTY_FILTERS)}>Clear search and filters</Button>
        </Card>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">{count} {count === 1 ? 'expense' : 'expenses'} · {formatNPR(months.reduce((s, m) => s + m.total, 0))}</p>
          {visible.map((m, i) => (
            <section key={m.start} aria-label={m.label} className="space-y-4">
              <details open={i === 0} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-b border-border font-serif text-xl [&::-webkit-details-marker]:hidden">
                  <h2>{m.label}</h2>
                  <ChevronDownIcon className="size-4 text-muted transition group-open:rotate-180" aria-hidden />
                  <span className="ml-auto shrink-0 tabular" data-testid="history-month-total">{formatNPR(m.total)}</span>
                </summary>
                <Patro start={m.start} end={m.end} totals={m.totals} onPick={goToDay} />
              </details>
              {m.days.map((d) => (
                <section key={d.date} id={`day-${d.date}`} tabIndex={-1} aria-label={d.date} className="scroll-mt-4">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <h3><DualDate iso={d.date} compact /></h3>
                    <span className="shrink-0 text-muted tabular">{formatNPR(m.totals.get(d.date)!)}</span>
                  </div>
                  <ExpenseList items={d.items} onOpen={openView} />
                </section>
              ))}
            </section>
          ))}
          {visible.length < months.length && (
            <Button className="w-full" onClick={() => setLimit(visible.reduce((n, m) => n + m.count, 0) + PAGE)}>Show older months</Button>
          )}
        </>
      )}
    </div>
    </Khata>
  );
}
