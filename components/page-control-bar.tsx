import type { ReactNode } from 'react';

export function PageControlBar({ title, action, tools }: { title: string; action?: ReactNode; tools?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
        {action}
      </div>
      {tools && <div className="flex min-w-0 flex-wrap items-center gap-2">{tools}</div>}
    </header>
  );
}
