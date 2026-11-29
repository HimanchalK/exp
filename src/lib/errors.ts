/** Turn storage errors into messages a person can act on. Never includes expense data. */
export function friendlyError(e: unknown): string {
  const name = (e as { name?: string })?.name ?? '';
  const inner = (e as { inner?: { name?: string } })?.inner?.name ?? '';
  if (name === 'QuotaExceededError' || inner === 'QuotaExceededError')
    return 'Your device storage is full. Free up space, then try again.';
  if (name === 'MissingAPIError' || name === 'InvalidStateError' || name === 'DatabaseClosedError' || name === 'OpenFailedError')
    return 'Local storage is unavailable in this browser (private mode can block it).';
  if (e instanceof Error && name === 'Error') return e.message;
  return 'Something went wrong while saving. Nothing was changed.';
}
