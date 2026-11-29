'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { z } from 'zod';
import { emptyRecordFilters, type RecordFilters } from '@/lib/record-filters';
import { propertyTypeSchema } from '@/lib/validations/property';
import { useWorkspaceAccount } from './dashboard-shell';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';
import { Label } from './ui/label';

const viewSchema = z.array(z.object({
  name: z.string().max(48),
  filters: z.object({ search: z.string(), status: z.string(), type: z.string(), minimum: z.string(), maximum: z.string(), location: z.string() }),
})).max(30);
type View = z.infer<typeof viewSchema>[number];

function ChoiceChip({ label, value, options, onChange }: {
  label: string; value: string; options: readonly string[]; onChange: (value: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="sm" variant={value ? 'secondary' : 'outline'} className="gap-1" />}>
        {label}{value ? ': ' + value : ''}<ChevronDown aria-hidden="true" className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={() => onChange('')}>All {label.toLowerCase()}</DropdownMenuItem>
        {options.map(option => <DropdownMenuItem key={option} onClick={() => onChange(option)}>{option}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RecordFilterBar({ kind, filters, onChange, statuses }: {
  kind: 'properties' | 'tenants';
  filters: RecordFilters;
  onChange: (filters: RecordFilters) => void;
  statuses: readonly string[];
}) {
  const account = useWorkspaceAccount();
  const key = 'bricaura.savedViews.' + account + '.' + kind;
  const [saved, setSaved] = useState<View[]>([]);
  const [panel, setPanel] = useState<'price' | 'location' | 'save' | null>(null);
  const [viewName, setViewName] = useState('');
  const [activeView, setActiveView] = useState<string>();
  const price = kind === 'properties' ? 'Rent' : 'Budget';
  const invalidRange = filters.minimum !== '' && filters.maximum !== '' && Number(filters.minimum) > Number(filters.maximum);

  useEffect(() => {
    try {
      const result = viewSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? '[]'));
      setSaved(result.success ? result.data : []);
    } catch {
      setSaved([]);
    }
  }, [key]);

  const builtIn: View[] = kind === 'properties' ? [{
    name: 'Available 2BHK under 25k',
    filters: { ...emptyRecordFilters, status: 'Available', type: '2BHK', maximum: '24999.99' },
  }] : [];
  const set = (field: keyof RecordFilters, value: string) => {
    onChange({ ...filters, [field]: value });
    setActiveView(undefined);
  };
  const toggle = (next: typeof panel) => setPanel(current => current === next ? null : next);

  return (
    <div className="space-y-2 border-b pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={filters.search} onChange={event => set('search', event.target.value)}
          aria-label={kind === 'properties' ? 'Search property records' : 'Search tenant records'}
          placeholder="Search records…" className="w-full sm:w-52" />
        <ChoiceChip label="Status" value={filters.status} options={statuses} onChange={value => set('status', value)} />
        <ChoiceChip label="Type" value={filters.type} options={propertyTypeSchema.options} onChange={value => set('type', value)} />
        <Button size="sm" variant={filters.minimum || filters.maximum ? 'secondary' : 'outline'}
          aria-expanded={panel === 'price'} onClick={() => toggle('price')}>
          {price}{filters.minimum || filters.maximum ? ': ' + (filters.minimum || '0') + '–' + (filters.maximum || 'Any') : ''}
        </Button>
        <Button size="sm" variant={filters.location ? 'secondary' : 'outline'}
          aria-expanded={panel === 'location'} onClick={() => toggle('location')}>
          <span className="max-w-32 truncate">{filters.location ? 'Location: ' + filters.location : 'Location'}</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="sm" variant="outline" className="gap-1" />}>
            {activeView ?? 'Saved views'}<ChevronDown aria-hidden="true" className="size-3" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {[...builtIn, ...saved].map(view => (
              <DropdownMenuItem key={view.name} onClick={() => { onChange(view.filters); setActiveView(view.name); }}>
                {view.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onClick={() => { setViewName(''); setPanel('save'); }}>Save current view</DropdownMenuItem>
            {activeView && saved.some(view => view.name === activeView) && (
              <DropdownMenuItem onClick={() => {
                const remaining = saved.filter(view => view.name !== activeView);
                localStorage.setItem(key, JSON.stringify(remaining));
                setSaved(remaining);
                setActiveView(undefined);
              }}>Remove current saved view</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        {Object.values(filters).some(Boolean) && <Button size="sm" variant="ghost" onClick={() => {
          onChange(emptyRecordFilters);
          setActiveView(undefined);
        }}>Clear filters</Button>}
      </div>
      {panel === 'price' && (
        <div className="flex flex-wrap items-end gap-2">
          <div><Label htmlFor="record-price-min">Minimum {price.toLowerCase()}</Label>
            <Input id="record-price-min" type="number" min="0" value={filters.minimum} onChange={event => set('minimum', event.target.value)} className="w-36" /></div>
          <div><Label htmlFor="record-price-max">Maximum {price.toLowerCase()}</Label>
            <Input id="record-price-max" type="number" min="0" value={filters.maximum} onChange={event => set('maximum', event.target.value)} className="w-36" /></div>
          {invalidRange && <span role="status" className="text-sm text-muted-foreground">Maximum must be at least the minimum.</span>}
        </div>
      )}
      {panel === 'location' && <div className="w-full sm:w-64">
        <Label htmlFor="record-location">Location contains</Label>
        <Input id="record-location" value={filters.location} onChange={event => set('location', event.target.value)} />
      </div>}
      {panel === 'save' && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
          event.preventDefault();
          const name = viewName.trim();
          if (!name || builtIn.some(view => view.name === name)) return;
          const next = [...saved.filter(view => view.name !== name), { name, filters }].slice(-30);
          localStorage.setItem(key, JSON.stringify(next));
          setSaved(next);
          setActiveView(name);
          setPanel(null);
        }}>
          <div><Label htmlFor="saved-view-name">View name</Label>
            <Input id="saved-view-name" maxLength={48} required value={viewName} onChange={event => setViewName(event.target.value)} /></div>
          <Button type="submit" size="sm" disabled={invalidRange || !viewName.trim() || builtIn.some(view => view.name === viewName.trim())}>Save view</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPanel(null)}>Cancel</Button>
        </form>
      )}
    </div>
  );
}
