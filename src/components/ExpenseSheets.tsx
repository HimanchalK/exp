import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { db } from '../lib/db/database';
import { deleteExpense } from '../lib/db/expenses';
import { formatAD, formatBS, formatTime } from '../lib/date/nepali-date';
import { friendlyError } from '../lib/errors';
import { formatNPR } from '../lib/money/npr';
import { useToday } from '../lib/useToday';
import { ExpenseForm } from './ExpenseForm';
import { METHOD } from './expense-bits';
import type { PaymentMethod } from '../lib/types';
import { Button, Sheet, useToast } from './ui';

type State = { mode: 'closed' } | { mode: 'add' } | { mode: 'view' | 'edit' | 'delete'; id: string };
type Api = { openAdd: () => void; openView: (id: string) => void; isFormOpen: boolean };
const Ctx = createContext<Api>({ openAdd: () => {}, openView: () => {}, isFormOpen: false });
export const useSheets = () => useContext(Ctx);

export function ExpenseSheetsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(() => ({ mode: location.search === '?add' ? 'add' : 'closed' }));
  // Launched from the home-screen shortcut: drop the flag so a reload doesn't reopen the sheet.
  useEffect(() => { if (location.search === '?add') history.replaceState(null, '', location.pathname); }, []);
  const today = useToday();
  const toast = useToast();
  const close = () => setS({ mode: 'closed' });
  const id = 'id' in s ? s.id : undefined;
  // undefined = loading, null = not found
  const expense = useLiveQuery(async () => (id ? (await db.expenses.get(id)) ?? null : null), [id]);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!id || deleting) return;
    setDeleting(true);
    try {
      await deleteExpense(id);
      toast({ kind: 'success', text: 'Expense deleted' });
      close();
    } catch (e) {
      toast({ kind: 'error', text: friendlyError(e) });
    } finally {
      setDeleting(false);
    }
  }

  const api: Api = {
    openAdd: () => setS({ mode: 'add' }),
    openView: (id) => setS({ mode: 'view', id }),
    isFormOpen: s.mode === 'add' || s.mode === 'edit',
  };

  return (
    <Ctx.Provider value={api}>
      {children}

      <Sheet open={s.mode === 'add'} onClose={close} title="Add expense">
        <ExpenseForm today={today} onDone={close} />
      </Sheet>

      <Sheet open={s.mode === 'edit' && !!expense} onClose={() => id && setS({ mode: 'view', id })} title="Edit expense">
        {expense && <ExpenseForm existing={expense} today={today} onDone={() => setS({ mode: 'view', id: expense.id })} />}
      </Sheet>

      <Sheet open={s.mode === 'view'} onClose={close} title="Expense">
        {expense ? (
          <div className="space-y-5">
            <div>
              <p className="text-3xl font-semibold tabular">{formatNPR(expense.amountPaisa)}</p>
              <p className="mt-1 text-lg break-words">{expense.title}</p>
            </div>
            <dl className="divide-y divide-border rounded-xl border border-border text-sm">
              {[
                ['Payment', <MethodLine m={expense.paymentMethod} />],
                ['Nepali date', formatBS(expense.date) ?? '—'],
                ['English date', formatAD(expense.date)],
                ['Time', expense.time ? formatTime(expense.time) : 'Not set'],
              ].map(([k, v], i) => (
                <div key={i} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setS({ mode: 'edit', id: expense.id })}><PencilIcon className="size-4" aria-hidden />Edit</Button>
              <Button onClick={() => setS({ mode: 'delete', id: expense.id })} className="text-danger"><Trash2Icon className="size-4" aria-hidden />Delete</Button>
            </div>
          </div>
        ) : expense === null ? (
          <p className="py-6 text-center text-muted">This expense no longer exists.</p>
        ) : null}
      </Sheet>

      <Sheet open={s.mode === 'delete' && !!expense} onClose={() => id && setS({ mode: 'view', id })} title="Delete expense?">
        {expense && (
          <div className="space-y-5">
            <p>
              <span className="font-medium break-words">“{expense.title}”</span> — {formatNPR(expense.amountPaisa)} on {formatBS(expense.date) ?? formatAD(expense.date)} will be permanently deleted.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setS({ mode: 'view', id: expense.id })} data-autofocus>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete'}</Button>
            </div>
          </div>
        )}
      </Sheet>
    </Ctx.Provider>
  );
}

function MethodLine({ m }: { m: PaymentMethod }) {
  const { Icon, label, hint } = METHOD[m];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-4" aria-hidden />{label} <span className="font-normal text-muted">· {hint}</span>
    </span>
  );
}
