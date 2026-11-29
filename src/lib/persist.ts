/** Best-effort request for persistent storage. Not a guarantee. */
let asked = false;
export async function requestPersistence(): Promise<boolean> {
  if (asked || !navigator.storage?.persist) return false;
  asked = true;
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}
