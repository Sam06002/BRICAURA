'use client';

import { Button } from '@/components/ui/button';

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-6" role="alert">
      <h1 className="text-xl font-semibold">Couldn’t load this page</h1>
      <p className="text-muted-foreground">Try again to reload your workspace.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
