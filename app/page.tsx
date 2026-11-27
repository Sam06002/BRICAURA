import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BRICAURA | Brokerage workspace',
  description: 'Manage owners, property inventory, tenant leads and follow-ups in one workspace.',
};

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <Building2 aria-hidden="true" className="size-5 text-indigo-600 dark:text-indigo-400" />
            BRICAURA
          </span>
          <Link className="rounded-sm text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300" href="/login">
            Agent sign-in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">Your brokerage workspace</h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600 dark:text-slate-300">
          Manage property inventory, owner contacts and tenant leads. Find matching rentals and keep track of your next follow-up.
        </p>
        <Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600">
          Open dashboard <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </main>
    </div>
  );
}
