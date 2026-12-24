import { useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DownloadIcon, FileSpreadsheetIcon, Share2Icon, ShieldCheckIcon, UploadIcon } from 'lucide-react';
import { Khata } from '../components/Khata';
import { DateField } from '../components/expense-bits';
import { Button, Card, Segmented, useToast } from '../components/ui';
import { db, getMeta } from '../lib/db/database';
import { expensesBetween } from '../lib/db/expenses';
import { bsMonthRange, formatAD, formatBS } from '../lib/date/nepali-date';
import { downloadFile } from '../lib/download';
import { MAX_BACKUP_BYTES, parseBackup, restoreMerge, restoreReplace, type ParsedBackup } from '../lib/export/backup';
import { canShareBackups, downloadBackup, shareBackup } from '../lib/export/actions';
import { buildCSV, csvFilename } from '../lib/export/csv';
import { friendlyError } from '../lib/errors';
import { getTheme, setTheme, type Theme } from '../lib/theme';
import type { PaymentMethod } from '../lib/types';
import { dateError } from '../lib/validation/expense';
import { isStandalone, useInstallPrompt } from '../lib/install';

function Section({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) {
  const id = `s-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 flex items-center gap-2 px-1 text-sm font-medium text-muted">{icon}{title}</h2>
      <Card className="space-y-4">{children}</Card>
    </section>
  );
}

export function Settings({ today }: { today: string }) {
  const [theme, setT] = useState<Theme>(getTheme);
  return (
    <Khata title="Settings">
    <div className="space-y-6">

      <Section title="Appearance">
        <Segmented label="Theme" value={theme} onChange={(t) => { setT(t); setTheme(t); }}
          options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </Section>

      <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">
        Your expenses are stored only in this browser on this device. Clearing site data, some uninstalls, or cleanup
        apps can erase them — back up regularly and keep the file somewhere safe.
      </p>

      <InstallSection />
      <BackupSection />
      <RestoreSection />
      <CsvSection today={today} />

      <Section title="About" icon={<ShieldCheckIcon className="size-4" aria-hidden />}>
        <p className="text-sm"><span className="font-medium">Exp</span> <span className="text-muted">version {__APP_VERSION__}</span></p>
        <p className="text-sm text-muted">
          Privacy: your expense data is stored locally on this device and is never sent to or synced with a server.
          Local browser storage is not encrypted. Backup files contain your personal expense information.
        </p>
      </Section>
    </div>
    </Khata>
  );
}

function BackupSection() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const last = useLiveQuery(() => getMeta<string>('lastBackupAt').then((v) => v ?? null));
  const count = useLiveQuery(() => db.expenses.count());
  const lastDate = last?.slice(0, 10);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try { await fn(); } catch (e) { toast({ kind: 'error', text: `Backup failed. ${friendlyError(e)}` }); } finally { setBusy(false); }
  }

  return (
    <Section title="Backup">
      <p className="text-sm">
        Last backed up:{' '}
        <span className="font-medium" data-testid="last-backup">
          {last === undefined ? '…' : last && lastDate ? `${formatBS(lastDate) ?? ''} · ${formatAD(lastDate)}` : 'Never'}
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" disabled={busy} onClick={() => run(async () => {
          const n = await downloadBackup();
          toast({ kind: 'success', text: n ? `Backup downloaded (${n} expenses)` : 'Backup downloaded (no expenses yet)' });
        })}>
          <DownloadIcon className="size-4" aria-hidden />Export JSON backup
        </Button>
        {canShareBackups() && (
          <Button disabled={busy} onClick={() => run(async () => { if (await shareBackup()) toast({ kind: 'success', text: 'Backup shared' }); })}>
            <Share2Icon className="size-4" aria-hidden />Share…
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">{count ?? 0} expenses · The file includes all your expense details. Keep it private.</p>
    </Section>
  );
}

type Mode = 'merge' | 'replace';

function RestoreSection() {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<ParsedBackup | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<Mode>('merge');
  const [safety, setSafety] = useState(true);
  const [busy, setBusy] = useState(false);
  const current = useLiveQuery(() => db.expenses.count());

  const reset = () => { setParsed(null); setFileName(''); setError(''); setMode('merge'); setSafety(true); if (input.current) input.current.value = ''; };

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError('');
    setParsed(null);
    if (!file) return; // picker cancelled
    setFileName(file.name);
    if (file.size > MAX_BACKUP_BYTES) return setError('This file is too large to be an Exp backup.');
    try {
      const r = parseBackup(await file.text());
      if (!r.ok) return setError(r.error);
      setParsed(r.backup);
    } catch {
      setError('Could not read this file.');
    }
  }

  async function confirm() {
    if (!parsed || busy) return;
    setBusy(true);
    try {
      if (mode === 'replace') {
        if (safety && (current ?? 0) > 0) await downloadBackup();
        await restoreReplace(parsed.valid);
        toast({ kind: 'success', text: `Restored ${parsed.valid.length} expenses` });
      } else {
        const r = await restoreMerge(parsed.valid);
        toast({ kind: 'success', text: `Imported ${r.imported} · ${r.duplicates} already here · ${r.conflicts} conflicts skipped` });
      }
      reset();
    } catch (e) {
      setError(`Restore failed — nothing was changed. ${friendlyError(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Restore">
      <p className="text-sm text-muted">Pick an Exp backup file. Nothing changes until you review and confirm.</p>
      <input ref={input} type="file" accept="application/json,.json" className="sr-only" id="restore-file" onChange={onFile} tabIndex={-1} />
      <Button onClick={() => input.current?.click()} disabled={busy}><UploadIcon className="size-4" aria-hidden />Choose backup file</Button>
      {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

      {parsed && (
        <div className="space-y-4 rounded-xl border border-border p-4" data-testid="restore-preview">
          <div className="text-sm">
            <p className="truncate font-medium">{fileName}</p>
            <p><span className="font-semibold">{parsed.valid.length}</span> valid expenses
              {parsed.invalid.length > 0 && <> · <span className="text-danger font-semibold">{parsed.invalid.length}</span> invalid (will be skipped)</>}
            </p>
            {parsed.invalid.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-xs text-muted">
                {parsed.invalid.slice(0, 5).map((i) => <li key={i.index}>Record #{i.index + 1}: {i.reason}</li>)}
                {parsed.invalid.length > 5 && <li>…and {parsed.invalid.length - 5} more</li>}
              </ul>
            )}
          </div>

          {parsed.valid.length === 0 ? (
            <p className="text-sm text-danger">There is nothing valid to restore in this file.</p>
          ) : (
            <>
              <Segmented label="Restore mode" value={mode} onChange={setMode}
                options={[{ value: 'merge', label: 'Merge' }, { value: 'replace', label: 'Replace' }]} />
              {mode === 'merge' ? (
                <p className="text-sm text-muted">Keeps your current {current ?? 0} expenses and adds new ones from the backup. Records already here are skipped; nothing is overwritten.</p>
              ) : (
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-danger">All {current ?? 0} current expenses will be replaced by the {parsed.valid.length} from this backup.</p>
                  {(current ?? 0) > 0 && (
                    <label className="flex min-h-11 items-center gap-3">
                      <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={safety} onChange={(e) => setSafety(e.target.checked)} />
                      Download a safety backup of current data first
                    </label>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={reset} disabled={busy}>Cancel</Button>
                <Button variant={mode === 'replace' ? 'danger' : 'primary'} onClick={confirm} disabled={busy}>
                  {busy ? 'Restoring…' : mode === 'replace' ? 'Replace data' : 'Merge'}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </Section>
  );
}

function CsvSection({ today }: { today: string }) {
  const toast = useToast();
  const [start, setStart] = useState(() => bsMonthRange(today)?.start ?? today);
  const [end, setEnd] = useState(today);
  const [method, setMethod] = useState<'all' | PaymentMethod>('all');
  const invalid = dateError(start) || dateError(end);
  const rangeErr = !invalid && end < start ? 'End date can’t be before start date.' : undefined;
  const matches = useLiveQuery(
    async () => (invalid || rangeErr ? [] : (await expensesBetween(start, end)).filter((e) => method === 'all' || e.paymentMethod === method)),
    [start, end, method, invalid, rangeErr],
  );

  function exportCsv() {
    if (!matches?.length) return;
    try {
      downloadFile(csvFilename(start, end), buildCSV(matches), 'text/csv;charset=utf-8');
      toast({ kind: 'success', text: `Exported ${matches.length} expenses` });
    } catch (e) {
      toast({ kind: 'error', text: friendlyError(e) });
    }
  }

  return (
    <Section title="Export CSV" icon={<FileSpreadsheetIcon className="size-4" aria-hidden />}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateField id="c-start" label="From" value={start} onChange={setStart} />
        <DateField id="c-end" label="To" value={end} onChange={setEnd} error={rangeErr} />
      </div>
      <Segmented label="Payment method" value={method} onChange={setMethod}
        options={[{ value: 'all', label: 'All' }, { value: 'online', label: 'Online' }, { value: 'offline', label: 'Offline' }]} />
      <p className="text-sm" aria-live="polite" data-testid="csv-count">
        {matches === undefined ? '…' : matches.length === 0 ? 'No expenses match this range.' : `${matches.length} expenses will be exported.`}
      </p>
      <Button variant="primary" onClick={exportCsv} disabled={!matches?.length}>
        <DownloadIcon className="size-4" aria-hidden />Export CSV
      </Button>
    </Section>
  );
}


function InstallSection() {
  const { available, install } = useInstallPrompt();
  if (isStandalone()) return null;
  return (
    <Section title="Install app">
      {available ? (
        <>
          <p className="text-sm text-muted">Install Exp on your home screen. It opens like an app and works without a connection.</p>
          <Button variant="primary" onClick={install}>Install Exp</Button>
        </>
      ) : (
        <p className="text-sm text-muted">
          To install, open your browser menu and choose <span className="font-medium text-fg">Add to Home screen</span> or
          {' '}<span className="font-medium text-fg">Install app</span>. On iPhone, tap Share → Add to Home Screen.
        </p>
      )}
    </Section>
  );
}
