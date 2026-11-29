import { setMeta } from '../db/database';
import { allExpenses } from '../db/expenses';
import { nowTimestamp, todayISO } from '../date/nepali-date';
import { canShareFile, downloadFile } from '../download';
import { backupFilename, buildBackup } from './backup';

const MIME = 'application/json';

async function makeBackup() {
  const xs = await allExpenses();
  return { name: backupFilename(todayISO()), text: JSON.stringify(buildBackup(xs), null, 2), count: xs.length };
}

async function markBackedUp() {
  await setMeta('lastBackupAt', nowTimestamp());
}

/** Download a full JSON backup. Returns number of expenses included. */
export async function downloadBackup(): Promise<number> {
  const b = await makeBackup();
  downloadFile(b.name, b.text, MIME);
  await markBackedUp();
  return b.count;
}

/** Share via Web Share API where supported. Returns false if unsupported or cancelled. */
export async function shareBackup(): Promise<boolean> {
  const b = await makeBackup();
  const file = canShareFile(b.name, b.text, MIME);
  if (!file) return false;
  try {
    await navigator.share({ files: [file], title: 'Exp backup' });
  } catch {
    return false; // user cancelled
  }
  await markBackedUp();
  return true;
}

export const canShareBackups = () =>
  typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: MIME })] });
