import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArchiveRestoreIcon, XIcon } from 'lucide-react';
import { db, getMeta } from '../lib/db/database';
import { daysBetween } from '../lib/date/diff';
import { todayISO } from '../lib/date/nepali-date';
import { downloadBackup } from '../lib/export/actions';
import { friendlyError } from '../lib/errors';
import { getFlag, setFlag } from '../lib/prefs';
import { Button, useToast } from './ui';

const STALE_DAYS = 14;
const SNOOZE_DAYS = 7;
const MIN_EXPENSES = 5;

export function BackupReminder() {
  const toast = useToast();
  const [dismissed, setDismissed] = useState(() => getFlag('backup-reminder-dismissed'));
  const state = useLiveQuery(async () => ({
    count: await db.expenses.count(),
    last: await getMeta<string>('lastBackupAt'),
  }));
  const today = todayISO();
  if (!state || state.count < MIN_EXPENSES) return null;
  const age = state.last ? daysBetween(state.last.slice(0, 10), today) : Infinity;
  if (age < STALE_DAYS) return null;
  if (dismissed && daysBetween(dismissed, today) < SNOOZE_DAYS) return null;

  const dismiss = () => { setFlag('backup-reminder-dismissed', today); setDismissed(today); };
  return (
    <div role="note" className="flex items-start gap-3 rounded-2xl border border-border bg-surface-2 p-4">
      <ArchiveRestoreIcon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
      <div className="flex-1 text-sm">
        <p className="font-medium">{state.last ? `Last backup was ${age} days ago` : 'You haven’t backed up yet'}</p>
        <p className="text-muted">Your expenses live only on this device. A backup file keeps them safe.</p>
        <Button variant="primary" className="mt-3 min-h-10" onClick={async () => {
          try { const n = await downloadBackup(); toast({ kind: 'success', text: `Backup downloaded (${n} expenses)` }); }
          catch (e) { toast({ kind: 'error', text: friendlyError(e) }); }
        }}>Back up now</Button>
      </div>
      <button type="button" onClick={dismiss} aria-label="Dismiss reminder" className="-m-2 grid size-11 place-items-center rounded-full hover:bg-surface">
        <XIcon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
