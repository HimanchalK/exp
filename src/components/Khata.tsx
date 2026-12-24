import type { ReactNode } from 'react';
import { cx } from './ui';

/** Every screen is a page of a khata, the red cloth ledger. `ruled` adds the margin that entry numbers sit in. */
export function Khata({ title, cover, ruled, children }: { title?: string; cover?: ReactNode; ruled?: boolean; children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col">
      {cover ?? (
        <div className="on-cover mx-auto flex w-full max-w-2xl items-end justify-between px-7 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4">
          <h1 className="font-serif text-3xl text-fg">{title}</h1>
          <span aria-hidden lang="ne" className="text-2xl text-accent">श्री</span>
        </div>
      )}
      <div className="page relative ml-2.5 flex flex-1 rounded-tl-xl bg-bg">
        <div className={cx(
          'relative mx-auto w-full max-w-2xl pt-5 pr-4 pb-[calc(6rem+var(--badge)+env(safe-area-inset-bottom))] md:pb-[calc(3rem+var(--badge))]',
          ruled ? 'ruled pl-12' : 'pl-5',
        )}>
          {children}
          <footer className="mt-8 text-center text-xs text-muted">
            Built by{' '}
            <a href="https://himanchalk.com.np" target="_blank" rel="author noopener" className="inline-block py-2 underline">Himanchal Khatiwada</a>
          </footer>
        </div>
      </div>
    </main>
  );
}
