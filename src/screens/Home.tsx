import { useLiveQuery } from 'dexie-react-hooks';
import { PlusIcon, ReceiptIcon } from 'lucide-react';
import { BackupReminder } from '../components/BackupReminder';
import { useSheets } from '../components/ExpenseSheets';
import { Sky } from '../components/Sky';
import { ExpenseList, METHOD, MethodTag, RollingNPR } from '../components/expense-bits';
import { Button, Card } from '../components/ui';
import { bsMonthRange, formatAD, formatADRange, formatBS } from '../lib/date/nepali-date';
import { expensesBetween } from '../lib/db/expenses';
import { formatNPR, sumPaisa } from '../lib/money/npr';
import type { Expense } from '../lib/types';

const NONE: Expense[] = [];

function split(xs: Expense[]) {
  return {
    total: sumPaisa(xs),
    online: sumPaisa(xs.filter((x) => x.paymentMethod === 'online')),
    offline: sumPaisa(xs.filter((x) => x.paymentMethod === 'offline')),
  };
}

export function Home({ today }: { today: string }) {
  const { openAdd, openView } = useSheets();
  const month = bsMonthRange(today);
  const start = month?.start ?? today, end = month?.end ?? today;
  const monthXs = useLiveQuery(() => expensesBetween(start, end), [start, end]);
  const todayXs = monthXs?.filter((x) => x.date === today);
  const t = split(todayXs ?? []);
  const m = split(monthXs ?? []);

  return (
    <div className="space-y-6">
      {month && <Sky start={month.start} end={month.end} today={today} expenses={monthXs ?? NONE} />}
      <header className="pointer-events-none relative flex h-[11.25rem] items-start justify-between gap-x-3 pt-1">
        <h1 className="font-serif text-xl">{formatBS(today)}</h1>
        <p className="pt-1 text-sm">{formatAD(today)}</p>
      </header>

      <section aria-labelledby="today-h">
        <div className="flex items-baseline justify-between text-sm text-muted">
          <h2 id="today-h">Spent today</h2>
          <p>{todayXs?.length ?? 0} {todayXs?.length === 1 ? 'expense' : 'expenses'}</p>
        </div>
        <p className="mt-1 font-serif text-[2.75rem] leading-tight tracking-tight" data-testid="today-total">{monthXs ? <RollingNPR paisa={t.total} /> : formatNPR(0)}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {(['online', 'offline'] as const).map((k) => (
            <p key={k} className="flex items-center gap-1.5">
              <MethodTag method={k} />
              <span className="font-medium tabular" data-testid={`today-${k}`}>{formatNPR(t[k])}</span>
            </p>
          ))}
        </div>
      </section>

      {month && (
        <Card aria-labelledby="month-h">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="month-h" className="font-serif text-lg">{month.label}</h2>
            <p className="font-serif text-lg" data-testid="month-total">{monthXs ? <RollingNPR paisa={m.total} /> : formatNPR(0)}</p>
          </div>
          <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-muted tabular">
            <p>{formatADRange(month.start, month.end)}</p>
            <p>{METHOD.online.label} {formatNPR(m.online)} · {METHOD.offline.label} {formatNPR(m.offline)}</p>
          </div>
          <p className="mt-3 border-t border-border pt-3 text-xs text-muted">Your spending shapes the mountains: the taller the peak, the costlier the day.</p>
        </Card>
      )}

      <BackupReminder />

      <section aria-labelledby="list-h">
        <h2 id="list-h" className="font-serif text-xl">Today’s expenses</h2>
        {todayXs === undefined ? null : todayXs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <ReceiptIcon className="size-8 text-muted" aria-hidden />
            <div>
              <p className="font-medium">Nothing recorded today</p>
              <p className="text-sm text-muted">Add an expense in a few seconds.</p>
            </div>
            <Button variant="primary" onClick={openAdd}><PlusIcon className="size-4" aria-hidden />Add expense</Button>
          </div>
        ) : (
          <ExpenseList items={todayXs} onOpen={openView} />
        )}
      </section>
    </div>
  );
}
