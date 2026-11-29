'use client';

import { useActionState } from 'react';
import { saveFollowUp } from '@/app/actions/follow-up';
import { formatDate } from '@/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

export function RecordFollowUp({ kind, id, lastContact, visit }: {
  kind: 'properties' | 'tenants';
  id: string;
  lastContact?: string | null;
  visit?: string | null;
}) {
  const [state, action, pending] = useActionState(
    async (_state: { error?: string; message?: string }, form: FormData) => saveFollowUp(form),
    {},
  );

  return (
    <section id="follow-up" className="scroll-mt-16 space-y-2 rounded-md border bg-card p-card" aria-labelledby="record-follow-up-title">
      <h2 id="record-follow-up-title" className="font-semibold">Follow-up activity</h2>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <form action={action} className="space-y-1">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="intent" value="contact" />
          <p className="text-xs text-muted-foreground">Last contact: {lastContact ? formatDate(lastContact) : 'Not recorded'}</p>
          <Button type="submit" variant="outline" disabled={pending}>Log contact now</Button>
        </form>
        <form action={action} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="intent" value="visit" />
          <div className="space-y-1">
            <Label htmlFor="record-visit-date" className="text-xs">Scheduled visit</Label>
            <Input key={visit ?? 'none'} id="record-visit-date" type="date" name="visit" defaultValue={visit ?? ''} />
          </div>
          <Button type="submit" variant="outline" disabled={pending}>Save visit date</Button>
        </form>
      </div>
      {(state.error || state.message) && <p role="status" className="text-sm text-muted-foreground">{state.error ?? state.message}</p>}
    </section>
  );
}
