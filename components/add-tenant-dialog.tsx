'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { tenantFormSchema, type TenantFormData } from '@/lib/validations/tenant';
import { createTenant } from '@/app/actions/tenants';
import { FormSheet } from '@/components/form-sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus } from 'lucide-react';
import type { PropertyType, FurnishingPreference, TenantStatus } from '@/types';

interface AddTenantDialogProps {
  controlledOpen?: boolean;
  onControlledOpenChange?: (open: boolean) => void;
  onTenantAdded?: () => void;
}

const ALL_PROPERTY_TYPES: PropertyType[] = [
  '1BHK',
  '2BHK',
  '3BHK',
  '4BHK',
  'Shop',
  'Office',
  'Warehouse',
  'Other',
];

const SUGGESTED_LOCALITIES = [
  'Indiranagar',
  'Koramangala',
  'HSR Layout',
  'Whitefield',
  'Bellandur',
  'JP Nagar',
  'Marathahalli',
];

export function AddTenantDialog({ onTenantAdded, controlledOpen, onControlledOpenChange }: AddTenantDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onControlledOpenChange ?? setInternalOpen;

  const [preferredLocationsText, setPreferredLocationsText] = useState('Indiranagar, Koramangala');
  const [selectedTypes, setSelectedTypes] = useState<PropertyType[]>(['2BHK', '3BHK']);
  const [selectedStatus, setSelectedStatus] = useState<TenantStatus>('New');
  const [selectedFurnishing, setSelectedFurnishing] = useState<FurnishingPreference>('Semi-furnished');

  const {
    register,
    getValues,
    formState: { isDirty, defaultValues },
    setValue,
    reset,
  } = useForm<TenantFormData>({
    defaultValues: {
      name: '',
      contact: '',
      budget_min: 20000,
      budget_max: 35000,
      preferred_locations: ['Indiranagar', 'Koramangala'],
      preferred_type: ['2BHK', '3BHK'],
      furnishing_preference: 'Semi-furnished',
      move_in_date: new Date().toISOString().split('T')[0],
      next_follow_up: '',
      special_requirements: '',
      status: 'New',
      notes: '',
    },
  });

  const toggleType = (t: PropertyType) => {
    let updated: PropertyType[];
    if (selectedTypes.includes(t)) {
      if (selectedTypes.length > 1) {
        updated = selectedTypes.filter((item) => item !== t);
      } else {
        updated = selectedTypes;
      }
    } else {
      updated = [...selectedTypes, t];
    }
    setSelectedTypes(updated);
  };

  const addSuggestedLocality = (loc: string) => {
    const current = preferredLocationsText
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!current.includes(loc)) {
      const updated = [...current, loc].join(', ');
      setPreferredLocationsText(updated);
    }
  };

  const initialSelection = defaultValues?.preferred_type ?? [];
  const selectionChanged = selectedTypes.length !== initialSelection.length || selectedTypes.some(value => !initialSelection.includes(value));
  const locationsChanged = preferredLocationsText !== 'Indiranagar, Koramangala';

  function resetDraft() {
    reset();
    setPreferredLocationsText('Indiranagar, Koramangala');
    setSelectedTypes(['2BHK', '3BHK']);
    setSelectedStatus('New');
    setSelectedFurnishing('Semi-furnished');
  }

  async function save() {
    const rawData = getValues();
    const locations = preferredLocationsText
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = tenantFormSchema.safeParse({
      ...rawData,
      budget_min: Number(rawData.budget_min),
      budget_max: Number(rawData.budget_max),
      preferred_locations: locations.length > 0 ? locations : ['Any'],
      preferred_type: selectedTypes,
      furnishing_preference: selectedFurnishing,
      status: selectedStatus,
    });

    if (!parsed.success) {
      return parsed.error.issues[0]?.message || 'Validation error';
    }

    const res = await createTenant({
      ...parsed.data,
      special_requirements: parsed.data.special_requirements || null,
      notes: parsed.data.notes || null,
    });

    if (res.error) return res.error;
    if (onTenantAdded) onTenantAdded();
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={next => {
        if (!next) resetDraft();
        setOpen(next);
      }}
      onAddAnother={resetDraft}
      title="Register Tenant Lead"
      description="Record tenant criteria, budget ranges, pipeline stage, and move-in timeline."
      dirty={isDirty || selectionChanged || locationsChanged}
      onSave={save}
      trigger={controlledOpen === undefined ? (
        <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
          <UserPlus className="w-4 h-4" />
          Add Tenant
        </Button>
      ) : undefined}
    >
      {/* Section: Identity & Stage */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Lead Identity & Pipeline Stage
        </h3>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="tenant-name">Tenant Full Name</Label>
            <Input id="tenant-name" placeholder="Priya Sharma" required {...register('name')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tenant-contact">Phone</Label>
            <Input id="tenant-contact" aria-describedby="tenant-contact-help" placeholder="+91 9812345678" required {...register('contact')} />
            <p id="tenant-contact-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tenant-status">Initial Pipeline Stage</Label>
          <Select
            value={selectedStatus}
            onValueChange={(val) => {
              if (val) {
                const st = val as TenantStatus;
                setSelectedStatus(st);
                setValue('status', st, { shouldDirty: true });
              }
            }}
          >
            <SelectTrigger id="tenant-status">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New">New Lead</SelectItem>
              <SelectItem value="Site Visit Done">Site Visit Done</SelectItem>
              <SelectItem value="Negotiating">Negotiating</SelectItem>
              <SelectItem value="Closed">Closed (Deal Won)</SelectItem>
              <SelectItem value="Lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Section: Budget Range */}
      <div className="space-y-4 pt-2 border-t border-border">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Budget Constraints
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="budget_min">Min Budget (₹)</Label>
            <Input id="budget_min" type="number" required {...register('budget_min', { valueAsNumber: true })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="budget_max">Max Budget (₹)</Label>
            <Input id="budget_max" type="number" required {...register('budget_max', { valueAsNumber: true })} />
          </div>
        </div>
      </div>

      {/* Section: Preferences */}
      <div className="space-y-4 pt-2 border-t border-border">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Property Preferences
        </h3>

        <fieldset className="space-y-2">
          <legend className="text-[13px] font-medium whitespace-nowrap">Property types</legend>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {ALL_PROPERTY_TYPES.map((t) => {
              const isSelected = selectedTypes.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleType(t)}
                  className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-muted text-muted-foreground border-border'
                      : 'bg-muted text-foreground border-transparent hover:bg-muted'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Select all that apply.</p>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="locations" className="flex items-center gap-1.5">
            Target localities
          </Label>
          <Input
            id="locations"
            aria-describedby="locations-help"
            value={preferredLocationsText}
            onChange={(e) => setPreferredLocationsText(e.target.value)}
            placeholder="e.g. Whitefield, HSR Layout, Koramangala"
          />
          <p id="locations-help" className="text-xs text-muted-foreground">Separate localities with commas.</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted-foreground">
            <span className="text-[11px]">Quick Add:</span>
            {SUGGESTED_LOCALITIES.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => addSuggestedLocality(loc)}
                className="text-[11px] px-2 py-0.5 rounded-md bg-muted hover:bg-muted hover:text-foreground text-muted-foreground transition-colors"
              >
                + {loc}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="furnishing_pref">Furnishing Preference</Label>
            <Select
              value={selectedFurnishing}
              onValueChange={(val) => {
                if (val) {
                  const f = val as FurnishingPreference;
                  setSelectedFurnishing(f);
                  setValue('furnishing_preference', f, { shouldDirty: true });
                }
              }}
            >
              <SelectTrigger id="furnishing_pref">
                <SelectValue placeholder="Select preference" />
              </SelectTrigger>
              <SelectContent>
                {(['Any', 'Unfurnished', 'Semi-furnished', 'Fully-furnished'] as FurnishingPreference[]).map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="move_in">Expected Move-in Date</Label>
            <Input id="move_in" type="date" required {...register('move_in_date')} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="next_follow_up">Next follow-up (optional)</Label>
          <Input
            id="next_follow_up"
            type="date"
            {...register('next_follow_up')}
          />
        </div>
      </div>

      {/* Section: Special Requirements & Notes */}
      <div className="space-y-4 pt-2 border-t border-border">
        <div className="space-y-2">
          <Label htmlFor="reqs">Special Requirements</Label>
          <Input
            id="reqs"
            placeholder="e.g. Pet-friendly, high floor, gated society, car parking"
            {...register('special_requirements')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="notes">Broker Notes (Optional)</Label>
          <Textarea
            id="notes"
            placeholder="e.g. Budget is slightly flexible for 3BHK with club amenities."
            {...register('notes')}
          />
        </div>
      </div>
    </FormSheet>
  );
}
