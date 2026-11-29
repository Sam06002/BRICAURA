import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BRICAURA | Brokerage workspace',
  description: 'Manage owners, property inventory, tenant leads and follow-ups in one workspace.',
};

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-page py-4">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
            BRICAURA
          </span>
          <Link className="rounded-md text-sm font-semibold text-primary hover:underline" href="/login">
            Agent sign-in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-page">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">Your brokerage workspace</h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">
          Manage property inventory, owner contacts and tenant leads. Find matching rentals and keep track of your next follow-up.
        </p>
        <Link href="/dashboard" className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          Open dashboard <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </main>
    </div>
  );
}
