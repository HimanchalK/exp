import { useLiveQuery } from 'dexie-react-hooks';
import { PlusIcon, ReceiptIcon } from 'lucide-react';
import { BackupReminder } from '../components/BackupReminder';
import { useSheets } from '../components/ExpenseSheets';
import { ExpenseRow, METHOD } from '../components/expense-bits';
import { Button, Card } from '../components/ui';
import { bsMonthRange, formatAD, formatADRange, formatBS } from '../lib/date/nepali-date';
import { expensesBetween } from '../lib/db/expenses';
import { formatNPR, sumPaisa } from '../lib/money/npr';
import type { Expense } from '../lib/types';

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
    <div className="space-y-4">
      <header className="pt-2">
        <p className="text-sm text-muted">Today</p>
        <h1 className="text-2xl font-semibold">{formatBS(today)}</h1>
        <p className="text-muted">{formatAD(today)}</p>
      </header>

      <BackupReminder />

      <Card aria-labelledby="today-h">
        <h2 id="today-h" className="text-sm text-muted">Spent today</h2>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular" data-testid="today-total">{formatNPR(t.total)}</p>
        <p className="mt-1 text-sm text-muted">{todayXs?.length ?? 0} {todayXs?.length === 1 ? 'expense' : 'expenses'}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {(['online', 'offline'] as const).map((k) => {
            const { Icon, label } = METHOD[k];
            return (
              <div key={k} className="rounded-xl bg-surface-2 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" aria-hidden />{label}</p>
                <p className="mt-0.5 font-semibold tabular" data-testid={`today-${k}`}>{formatNPR(t[k])}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {month && (
        <Card aria-labelledby="month-h" className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 id="month-h" className="text-sm text-muted">{month.label}</h2>
            <p className="mt-1 text-2xl font-semibold tabular" data-testid="month-total">{formatNPR(m.total)}</p>
            <p className="text-xs text-muted">{formatADRange(month.start, month.end)}</p>
          </div>
          <div className="shrink-0 space-y-0.5 text-right text-xs text-muted tabular">
            <p>{METHOD.online.label} {formatNPR(m.online)}</p>
            <p>{METHOD.offline.label} {formatNPR(m.offline)}</p>
          </div>
        </Card>
      )}

      <section aria-labelledby="list-h">
        <h2 id="list-h" className="mb-1 px-1 text-sm font-medium text-muted">Today's expenses</h2>
        {todayXs === undefined ? null : todayXs.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <ReceiptIcon className="size-8 text-muted" aria-hidden />
            <div>
              <p className="font-medium">Nothing recorded today</p>
              <p className="text-sm text-muted">Add an expense in a few seconds.</p>
            </div>
            <Button variant="primary" onClick={openAdd}><PlusIcon className="size-4" aria-hidden />Add expense</Button>
          </Card>
        ) : (
          <Card className="p-1">
            <ul className="divide-y divide-border">{todayXs.map((e) => <ExpenseRow key={e.id} e={e} onOpen={openView} />)}</ul>
          </Card>
        )}
      </section>
    </div>
  );
}
