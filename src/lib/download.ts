/** Trigger a normal browser download. Everything stays on the device. */
export function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function canShareFile(name: string, content: string, mime: string): File | null {
  const file = new File([content], name, { type: mime });
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }) ? file : null;
}
