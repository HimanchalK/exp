import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckIcon, CircleAlertIcon, XIcon } from 'lucide-react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

const BTN = {
  primary: 'bg-accent text-accent-fg hover:brightness-110 active:brightness-95',
  secondary: 'bg-surface-2 text-fg hover:brightness-95 active:brightness-90 dark:hover:brightness-125',
  danger: 'bg-danger text-white hover:brightness-110 active:brightness-95 dark:text-stone-950',
  ghost: 'text-fg hover:bg-surface-2',
};

export function Button({ variant = 'secondary', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium select-none',
        'disabled:pointer-events-none disabled:opacity-50',
        BTN[variant], className,
      )}
    />
  );
}

/** Bottom sheet on mobile, centered dialog on larger screens. Native <dialog>: focus trap + Esc for free. */
/** Put `data-autofocus` on the element to focus when the sheet opens. */
export function Sheet({ open, onClose, title, children, labelledBy }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  const id = labelledBy ?? `sheet-${title.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <h2 id={id} className="font-serif text-xl">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-surface-2">
              <XIcon className="size-5" aria-hidden />
            </button>
          </div>
          <div className="overflow-y-auto px-5 pb-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; label: string; options: { value: T; label: ReactNode }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-10 rounded-lg px-3 text-sm font-medium transition',
            value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function FieldError({ id, msg }: { id: string; msg?: string }) {
  return msg ? <p id={id} role="alert" className="mt-1.5 text-sm text-danger">{msg}</p> : null;
}

export const inputCls =
  'w-full min-h-12 rounded-xl border border-border bg-surface px-3.5 text-base text-fg placeholder:text-muted/70 ' +
  'focus:border-accent focus:outline-none focus-visible:outline-2 aria-invalid:border-danger';

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={cx('rounded-2xl bg-surface p-4 shadow-hairline', className)} />;
}

/* ---------- Toasts ---------- */
type Toast = { id: number; kind: 'success' | 'error' | 'info'; text: string; action?: { label: string; run: () => void } };
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((xs) => [...xs, { ...t, id }]);
    if (!t.action) setTimeout(() => setToasts((xs) => xs.filter((x) => x.id !== id)), t.kind === 'error' ? 6000 : 2500);
  }, []);
  const dismiss = (id: number) => setToasts((xs) => xs.filter((x) => x.id !== id));
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--badge)+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-4 md:bottom-[calc(1.5rem+var(--badge))]" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-fg px-4 py-3 text-sm text-bg shadow-lg">
            {t.kind === 'success' ? <CheckIcon className="size-4 shrink-0" aria-hidden /> : t.kind === 'error' ? <CircleAlertIcon className="size-4 shrink-0" aria-hidden /> : null}
            <span className="flex-1">{t.text}</span>
            {t.action && (
              <>
                <button className="font-semibold underline-offset-2 hover:underline" onClick={() => { dismiss(t.id); t.action!.run(); }}>{t.action.label}</button>
                <button aria-label="Dismiss" onClick={() => dismiss(t.id)}><XIcon className="size-4" aria-hidden /></button>
              </>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
