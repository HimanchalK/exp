import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PlusIcon, ReceiptIcon } from 'lucide-react';
import { BackupReminder } from '../components/BackupReminder';
import { useSheets } from '../components/ExpenseSheets';
import { Changa, Cord } from '../components/Changa';
import { Khata } from '../components/Khata';
import { ExpenseList, METHOD, MethodTag, RollingNPR } from '../components/expense-bits';
import { Button, cx } from '../components/ui';
import { addDays, bsMonthRange, formatADRange, toBS } from '../lib/date/nepali-date';
import { BS_MONTHS } from '../nepali/nepali-date';
import { db } from '../lib/db/database';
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

/** The day's date stamp. It comes down again whenever an entry is added. */
function Stamp({ today, count }: { today: string; count: number }) {
  const [seen] = useState(count);
  const bs = toBS(today);
  if (!bs || !count) return null;
  return <div key={count} aria-hidden className={cx('stamp max-[359px]:hidden', count > seen && 'hit')}>{bs.day}<br />{BS_MONTHS.en[bs.month]}<br />{bs.year}</div>;
}

export function Home({ today }: { today: string }) {
  const { openAdd, openView } = useSheets();
  const month = bsMonthRange(today);
  const start = month?.start ?? today, end = month?.end ?? today;
  const weekStart = addDays(today, -6); // the kites may reach back into last month
  const from = weekStart < start ? weekStart : start;
  const xs = useLiveQuery(() => expensesBetween(from, end), [from, end]);
  const isNew = useLiveQuery(() => db.expenses.count()) === 0;
  const todayXs = xs?.filter((x) => x.date === today);
  const t = split(todayXs ?? []);
  const m = split(xs?.filter((x) => x.date >= start) ?? []);

  return (
    <Khata ruled cover={<Changa today={today} expenses={xs} />}>
      <Cord />
      {todayXs && <Stamp today={today} count={todayXs.length} />}
      <div className="space-y-6">
        <section aria-labelledby="today-h">
          <div className="flex gap-2 text-sm text-muted">
            <h2 id="today-h">Spent today</h2><span aria-hidden>·</span>
            <p>{todayXs?.length ?? 0} {todayXs?.length === 1 ? 'expense' : 'expenses'}</p>
          </div>
          <p className="total mt-1 w-fit pr-1 pb-0.5 font-serif text-[2.5rem] leading-tight tracking-tight text-seal" data-testid="today-total">{xs ? <RollingNPR paisa={t.total} /> : formatNPR(0)}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {(['online', 'offline'] as const).map((k) => (
              <p key={k} className="flex items-center gap-1.5">
                <MethodTag method={k} />
                <span className="font-medium tabular" data-testid={`today-${k}`}>{formatNPR(t[k])}</span>
              </p>
            ))}
          </div>
        </section>

        {month && (
          <section aria-labelledby="month-h" className="border-y border-border py-3">
            <div className="flex items-baseline justify-between gap-4 font-serif text-lg">
              <h2 id="month-h">{month.label}</h2>
              <p data-testid="month-total">{xs ? <RollingNPR paisa={m.total} /> : formatNPR(0)}</p>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-xs text-muted tabular">
              <p>{formatADRange(month.start, month.end)}</p>
              <p>{METHOD.online.label} {formatNPR(m.online)} · {METHOD.offline.label} {formatNPR(m.offline)}</p>
            </div>
          </section>
        )}

        <BackupReminder />

        <section aria-labelledby="list-h">
          <h2 id="list-h" className="font-serif text-xl">Today’s expenses</h2>
          {todayXs && <ExpenseList live items={todayXs} onOpen={openView} />}
          {todayXs?.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <ReceiptIcon className="size-8 text-muted" aria-hidden />
              <div>
                <p className="font-medium">Nothing recorded today</p>
                <p className="text-sm text-muted">{isNew
                  ? 'Exp is a free, private expense tracker for Nepal. It uses Nepali dates, works offline and needs no account.'
                  : 'Add an expense in a few seconds.'}</p>
              </div>
              <Button variant="primary" onClick={openAdd}><PlusIcon className="size-4" aria-hidden />Add expense</Button>
            </div>
          )}
        </section>
      </div>
    </Khata>
  );
}
