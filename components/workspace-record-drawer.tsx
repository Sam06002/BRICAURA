'use client';

import Link from 'next/link';
import { useRef, useState, useTransition, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import { updateProperty } from '@/app/actions/properties';
import { updateTenant } from '@/app/actions/tenants';
import { isProperty, recordName, type WorkspaceRecord } from '@/lib/record-filters';
import { formatCurrency, formatDate } from '@/utils';
import type { Owner } from '@/types';
import { EditPropertyDialog } from './edit-property-dialog';
import { EditTenantDialog } from './edit-tenant-dialog';
import { RecordFollowUp } from './record-follow-up';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';

export function WorkspaceRecordDrawer({ record, owners, onClose, returnFocus }: {
  record: WorkspaceRecord; owners: Owner[]; onClose: () => void; returnFocus: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const returningFromEdit = useRef(false);
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState(record.notes ?? '');
  const [message, setMessage] = useState('');
  const property = isProperty(record);
  const owner = property ? owners.find(owner => owner.id === record.owner_id) : undefined;
  const details = property
    ? [['Type', record.type], ['Rent', formatCurrency(record.rent)], ['Deposit', formatCurrency(record.deposit)], ['Furnishing', record.furnishing], ['Available from', formatDate(record.available_from)]]
    : [['Contact', record.contact], ['Budget', formatCurrency(record.budget_min) + ' – ' + formatCurrency(record.budget_max)], ['Preferred types', record.preferred_type.join(', ')], ['Preferred locations', record.preferred_locations.join(', ')], ['Move-in', formatDate(record.move_in_date)]];

  if (editing) {
    return property
      ? <EditPropertyDialog property={record} open onOpenChange={setEditing} onPropertyUpdated={() => router.refresh()} />
      : <EditTenantDialog tenant={record} open onOpenChange={setEditing} onTenantUpdated={() => router.refresh()} />;
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) { returningFromEdit.current = false; onClose(); } }}>
      <DialogContent initialFocus={() => returningFromEdit.current ? editButton.current : true}
        finalFocus={() => returningFromEdit.current ? false : returnFocus.current}
        className="left-auto right-0 top-0 flex h-dvh max-h-dvh w-full max-w-[480px] translate-x-0 translate-y-0 flex-col overflow-y-auto rounded-none border-y-0 animate-none! border-r-0 p-4 sm:max-w-[480px]">
        <header className="pr-8">
          <DialogTitle className="break-words text-lg font-semibold">{recordName(record)}</DialogTitle>
          <DialogDescription>{property ? 'Property' : 'Tenant'} · {record.status}</DialogDescription>
        </header>
        <Tabs defaultValue="details" className="min-w-0">
          <TabsList aria-label="Record sections">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="owner">Owner</TabsTrigger>
            <TabsTrigger value="visits">Visits</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <Button ref={editButton} size="sm" onClick={() => {
                returningFromEdit.current = true;
                setEditing(true);
              }}>Edit</Button>
              <Link href={(property ? '/properties/' : '/tenants/') + record.id} className="underline">Open full record</Link>
            </div>
            <dl className="divide-y rounded-md border">
              {details.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 p-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words">{value || '—'}</dd>
                </div>
              ))}
            </dl>
            {property && record.photo_link && <a href={record.photo_link} target="_blank" rel="noopener noreferrer" className="underline">View photos</a>}
          </TabsContent>
          <TabsContent value="owner" className="space-y-2 pt-2">
            {property ? (
              <>
                <p className="font-medium">{owner?.name ?? record.owner_name}</p>
                <a href={'tel:' + (owner?.phone ?? record.owner_contact)} className="block underline">{owner?.phone ?? record.owner_contact}</a>
                {owner?.email && <a href={'mailto:' + owner.email} className="block underline">{owner.email}</a>}
                {owner && <Link href={'/owners/' + owner.id} className="inline-block underline">View owner record</Link>}
              </>
            ) : <p className="text-muted-foreground">Owner details are listed on individual properties. <Link className="underline" href="/matching">View matches</Link></p>}
          </TabsContent>
          <TabsContent value="visits" className="space-y-2 pt-2">
            {!property && <p className="text-muted-foreground">Next follow-up: {record.next_follow_up ? formatDate(record.next_follow_up) : 'Not scheduled'}</p>}
            <RecordFollowUp kind={property ? 'properties' : 'tenants'} id={record.id} lastContact={record.last_contact_at} visit={record.visit_on} />
          </TabsContent>
          <TabsContent value="notes" className="space-y-2 pt-2">
            <form className="space-y-2" onSubmit={event => {
              event.preventDefault();
              startTransition(async () => {
                const update = { notes: note.trim() || null };
                const result = await (property ? updateProperty(record.id, update) : updateTenant(record.id, update));
                setMessage(result.error ?? 'Notes saved.');
                if (result.success) router.refresh();
              });
            }}>
              <Label htmlFor="drawer-record-notes">Broker notes</Label>
              <Textarea id="drawer-record-notes" rows={5} value={note} onChange={event => { setNote(event.target.value); setMessage(''); }} />
              <Button type="submit" size="sm" disabled={pending}>Save notes</Button>
              {message && <p role="status" className="text-muted-foreground">{message}</p>}
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
