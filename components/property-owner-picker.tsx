'use client';

import { useId, useState } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { normalizePhone } from '@/lib/phone';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Button } from './ui/button';
import type { Owner } from '@/types';

export type OwnerChoice = { id: string | null; name: string; phone: string };
const newOwner = '+ Create new owner';
const display = (owner: OwnerChoice) => owner.name + ' · ' + owner.phone;

interface Props {
  owners: Owner[];
  value: OwnerChoice | null;
  creating: boolean;
  onCreating: (creating: boolean) => void;
  onChange: (owner: OwnerChoice | null) => void;
}

export function PropertyOwnerPicker({ owners, value, creating, onCreating, onChange }: Props) {
  const id = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const duplicate = phone.trim() && owners.find(owner => normalizePhone(owner.phone) === normalizePhone(phone));
  const options: (OwnerChoice | string)[] = [...owners];
  if (value && !owners.some(owner => owner.id === value.id)) options.push(value);
  options.push(newOwner);

  function finish(choice: OwnerChoice) {
    onChange({ id: choice.id, name: choice.name, phone: choice.phone });
    onCreating(false);
    setName('');
    setPhone('');
    setError('');
  }

  return <div className="space-y-2">
    <Label htmlFor={id}>Owner</Label>
    <Combobox.Root<OwnerChoice | string> items={options} value={value}
      itemToStringLabel={item => typeof item === 'string' ? item : display(item)}
      isItemEqualToValue={(a,b) => typeof a === 'string' || typeof b === 'string' ? a === b : a.id === b.id}
      filter={(item, query) => typeof item === 'string' || display(item).toLowerCase().includes(query.toLowerCase())}
      onValueChange={item => {
        if (item === newOwner) { onCreating(true); return; }
        if (item && typeof item !== 'string') finish(item);
        else onChange(null);
      }}>
      <Combobox.Input id={id} aria-required="true" placeholder="Search by name or phone" render={<Input />} />
      <Combobox.Portal><Combobox.Positioner sideOffset={4} className="z-[100] w-[var(--anchor-width)]">
        <Combobox.Popup className="rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          <Combobox.List className="max-h-56 overflow-auto">{(item: OwnerChoice | string) => (
            <Combobox.Item key={typeof item === 'string' ? item : item.id ?? 'draft'} value={item}
              className="cursor-pointer rounded px-2 py-2 text-sm data-highlighted:bg-muted">
              {typeof item === 'string' ? item : display(item)}
            </Combobox.Item>
          )}</Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
    {creating && <fieldset className="grid gap-2 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">Create new owner</legend>
      <Label htmlFor="owner_name">Name</Label>
      <Input id="owner_name" autoFocus value={name} onChange={e => setName(e.target.value)} />
      <Label htmlFor="owner_contact">Phone</Label>
      <Input id="owner_contact" type="tel" value={phone} aria-describedby="owner_contact-help" onChange={e => setPhone(e.target.value)} />
      <p id="owner_contact-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
      {duplicate && <p role="status" className="text-sm">This phone belongs to {duplicate.name}.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => { onCreating(false); setName(''); setPhone(''); setError(''); }}>Cancel owner</Button>
        <Button type="button" onClick={() => {
          if (duplicate) return finish(duplicate);
          if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 10) return setError('Enter a name and a valid phone number.');
          finish({ id: null, name: name.trim(), phone: normalizePhone(phone) });
        }}>{duplicate ? 'Use existing owner' : 'Use new owner'}</Button>
      </div>
    </fieldset>}
  </div>;
}
