'use client';

import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { getOwners } from '@/app/actions/owners';
import { createProperty, updateProperty } from '@/app/actions/properties';
import { furnishingSchema, photoSourceTypeSchema, propertyFormSchema, propertyStatusSchema, propertyTypeSchema } from '@/lib/validations/property';
import type { Owner, Property } from '@/types';
import { FormSheet } from './form-sheet';
import { PropertyOwnerPicker, type OwnerChoice } from './property-owner-picker';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';

const commonAmenities = ['Lift', 'Car Parking', 'Power Backup', '24x7 Security', 'Gym', 'Balcony', 'Gated Community'];
const sectionTitles = ['Pricing & availability', 'Furnishing & amenities', 'Photos', 'Notes'] as const;
type Section = typeof sectionTitles[number];

function draftFor(property?: Property) {
  return {
    location: property?.location ?? '', type: property?.type ?? '',
    rent: property ? String(property.rent) : '', deposit: property ? String(property.deposit) : '',
    available_from: property?.available_from ?? '', is_immediate: property?.is_immediate ?? false,
    status: property?.status ?? '', furnishing: property?.furnishing ?? '',
    amenities: property?.amenities ?? [], photo_source_type: property?.photo_source_type ?? '',
    photo_link: property?.photo_link ?? '', notes: property?.notes ?? '',
    owner: property ? { id: property.owner_id ?? null, name: property.owner_name, phone: property.owner_contact } as OwnerChoice : null,
  };
}

interface Props {
  property?: Property;
  owners?: Owner[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactElement;
  onPropertyAdded?: () => void;
  onPropertyUpdated?: (updated: Property) => void;
}

export function PropertyFormSheet({ property, owners, open, onOpenChange, trigger, onPropertyAdded, onPropertyUpdated }: Props) {
  const [draft, setDraft] = useState(() => draftFor(property));
  const [expanded, setExpanded] = useState<readonly Section[]>(property ? sectionTitles : []);
  const [creatingOwner, setCreatingOwner] = useState(false);
  const [directory, setDirectory] = useState(owners ?? []);
  const [directoryError, setDirectoryError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!open) return;
    let active = true;
    getOwners().then(result => {
      if (active) { setDirectory(result); setDirectoryError(false); }
    }).catch(() => { if (active) setDirectoryError(true); });
    return () => { active = false; };
  }, [open, revision]);

  function reset() {
    setDraft(draftFor(property));
    setExpanded(property ? sectionTitles : []);
    setCreatingOwner(false);
    setRevision(n => n + 1);
  }
  function change<K extends keyof typeof draft>(key: K, value: typeof draft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }
  const id = (field: string) => (property ? 'edit-' : '') + field;
  function select(field: 'type' | 'furnishing' | 'status' | 'photo_source_type', label: string, options: readonly string[]) {
    return <div className="space-y-2"><Label htmlFor={id(field)}>{label}</Label>
      <select id={id(field)} className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm"
        required={field === 'type'} value={draft[field]} onChange={e => change(field, e.target.value)}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select></div>;
  }
  function section(title: Section, summary: string, content: ReactNode) {
    const visible = expanded.includes(title);
    const panel = id('section-' + sectionTitles.indexOf(title));
    return <section className="border-t pt-4">
      <h3><button type="button" aria-expanded={visible} aria-controls={panel}
        className="flex w-full items-center gap-2 text-left text-sm font-semibold"
        onClick={() => setExpanded(current => visible ? current.filter(s => s !== title) : [...current, title])}>
        <span className="shrink-0">{title}</span>
        {!visible && <span className="truncate text-xs font-normal text-muted-foreground">{summary}</span>}
        <ChevronDown size={16} className={'ml-auto shrink-0 ' + (visible ? 'rotate-180' : '')} />
      </button></h3>
      <div id={panel} hidden={!visible} className="space-y-4 pt-4">{content}</div>
    </section>;
  }

  async function save() {
    if (creatingOwner) return 'Finish or cancel the new owner before saving.';
    if (!draft.owner) return 'Select an owner or create a new one.';
    const parsed = propertyFormSchema.safeParse({
      ...draft, location: draft.location.trim(), rent: Number(draft.rent),
      deposit: draft.deposit === '' ? undefined : Number(draft.deposit),
      status: draft.status || undefined, photo_source_type: draft.photo_source_type || undefined,
      photo_link: draft.photo_link.trim() || null, notes: draft.notes || null,
      owner_id: draft.owner.id, owner_name: draft.owner.name, owner_contact: draft.owner.phone,
      photos: property?.photos ?? [],
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = String(issue.path[0]);
      const sections: Record<string, Section> = { deposit: sectionTitles[0], available_from: sectionTitles[0], furnishing: sectionTitles[1], photo_link: sectionTitles[2] };
      const invalidSection = sections[field];
      if (invalidSection) setExpanded(current => current.includes(invalidSection) ? current : [...current, invalidSection]);
      if (field === 'deposit' && !draft.deposit) return 'Enter a deposit, or 0 for no deposit.';
      if (field === 'furnishing') return 'Select the furnishing.';
      return issue.message;
    }
    const payload = { ...parsed.data, notes: parsed.data.notes ?? null, photo_link: parsed.data.photo_link ?? null };
    if (property) {
      const result = await updateProperty(property.id, payload);
      if (result.error) return result.error;
      onPropertyUpdated?.({ ...property, ...payload });
    } else {
      const result = await createProperty(payload);
      if (result.error) return result.error;
      onPropertyAdded?.();
    }
  }
  const pricing = [
    draft.rent && 'Rent ' + Number(draft.rent).toLocaleString('en-IN'),
    draft.deposit && 'Deposit ' + Number(draft.deposit).toLocaleString('en-IN'),
    draft.is_immediate && 'Immediate', draft.available_from, draft.status,
  ].filter(Boolean).join(' · ');

  return <FormSheet open={open} onOpenChange={next => { reset(); onOpenChange(next); }} trigger={trigger}
    title={property ? 'Edit Property' : 'Add Property Listing'} description="Enter the listing details and choose an owner."
    dirty={creatingOwner || JSON.stringify(draft) !== JSON.stringify(draftFor(property))}
    onSave={save} onAddAnother={property ? undefined : reset}>
    <div className="space-y-2"><Label htmlFor={id('location')}>Location</Label>
      <Input id={id('location')} required placeholder="Area or address" value={draft.location} onChange={e => change('location', e.target.value)} /></div>
    {select('type', 'Type', propertyTypeSchema.options)}
    <div className="space-y-2"><Label htmlFor={id('rent')}>Monthly rent (₹)</Label>
      <Input id={id('rent')} required type="number" step="any" placeholder="e.g. 25,000" value={draft.rent} onChange={e => change('rent', e.target.value)} /></div>
    <PropertyOwnerPicker key={revision} owners={directory} value={draft.owner} creating={creatingOwner}
      onCreating={setCreatingOwner} onChange={owner => change('owner', owner)} />
    {directoryError && <p role="alert">Could not refresh owners. <button type="button" className="underline" onClick={() => setRevision(n => n+1)}>Retry</button></p>}
    {section(sectionTitles[0], pricing || 'No pricing or dates entered', <>
      <div className="space-y-2"><Label htmlFor={id('deposit')}>Deposit (₹)</Label>
        <Input id={id('deposit')} type="number" step="any" placeholder="e.g. 50,000" value={draft.deposit} onChange={e => change('deposit', e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor={id('available_from')}>Available from</Label>
        <Input id={id('available_from')} type="date" value={draft.available_from} onChange={e => change('available_from', e.target.value)} /></div>
      <Label><input type="checkbox" checked={draft.is_immediate} onChange={e => change('is_immediate', e.target.checked)} />Available immediately</Label>
      {select('status', 'Status', propertyStatusSchema.options)}
    </>)}
    {section(sectionTitles[1], [draft.furnishing, ...draft.amenities].filter(Boolean).join(' · ') || 'None selected', <>
      {select('furnishing', 'Furnishing', furnishingSchema.options)}
      <fieldset><legend className="mb-2 text-[13px] font-medium">Amenities</legend><div className="flex flex-wrap gap-2">
        {Array.from(new Set([...commonAmenities, ...draft.amenities])).map(amenity => {
          const selected = draft.amenities.includes(amenity);
          return <button key={amenity} type="button" aria-pressed={selected}
            className={'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ' + (selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input text-muted-foreground')}
            onClick={() => change('amenities', selected ? draft.amenities.filter(a => a !== amenity) : [...draft.amenities, amenity])}>
            {selected && <Check size={12} aria-hidden="true" />}{amenity}</button>;
        })}
      </div></fieldset>
    </>)}
    {section(sectionTitles[2], [draft.photo_source_type, draft.photo_link].filter(Boolean).join(' · ') || 'No photo reference', <>
      {select('photo_source_type', 'Source', photoSourceTypeSchema.options)}
      <div className="space-y-2"><Label htmlFor={id('photo_link')}>Link</Label>
        <Input id={id('photo_link')} placeholder="https://…" value={draft.photo_link} onChange={e => change('photo_link', e.target.value)} /></div>
    </>)}
    {section(sectionTitles[3], draft.notes.trim() || 'No notes', <div className="space-y-2">
      <Label htmlFor={id('notes')}>Broker notes</Label>
      <Textarea id={id('notes')} value={draft.notes} onChange={e => change('notes', e.target.value)} />
    </div>)}
  </FormSheet>;
}
