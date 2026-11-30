'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { tenantFormSchema, type TenantFormData } from '@/lib/validations/tenant';
import { updateTenant } from '@/app/actions/tenants';
import { FormSheet } from '@/components/form-sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Tenant, PropertyType, FurnishingPreference, TenantStatus } from '@/types';

interface EditTenantDialogProps {
  tenant: Tenant;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTenantUpdated?: (updated: Tenant) => void;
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

export function EditTenantDialog({
  tenant,
  open,
  onOpenChange,
  onTenantUpdated,
}: EditTenantDialogProps) {

  const [selectedTypes, setSelectedTypes] = useState<PropertyType[]>(tenant.preferred_type || ['2BHK']);
  const [locationInput, setLocationInput] = useState(tenant.preferred_locations ? tenant.preferred_locations.join(', ') : '');
  const [selectedStatus, setSelectedStatus] = useState<TenantStatus>(tenant.status || 'New');
  const [selectedFurnishing, setSelectedFurnishing] = useState<FurnishingPreference>(tenant.furnishing_preference || 'Semi-furnished');

  const {
    register,
    getValues,
    formState: { isDirty, defaultValues },
    setValue,
  } = useForm<TenantFormData>({
    defaultValues: {
      name: tenant.name,
      contact: tenant.contact,
      budget_min: Number(tenant.budget_min),
      budget_max: Number(tenant.budget_max),
      preferred_locations: tenant.preferred_locations || [],
      preferred_type: tenant.preferred_type || ['2BHK'],
      furnishing_preference: tenant.furnishing_preference || 'Semi-furnished',
      move_in_date: tenant.move_in_date,
      next_follow_up: tenant.next_follow_up || '',
      special_requirements: tenant.special_requirements || '',
      status: tenant.status || 'New',
      notes: tenant.notes || '',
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
    const current = locationInput
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!current.includes(loc)) {
      const updated = [...current, loc].join(', ');
      setLocationInput(updated);
    }
  };

  const initialSelection = defaultValues?.preferred_type ?? [];
  const selectionChanged = selectedTypes.length !== initialSelection.length || selectedTypes.some(value => !initialSelection.includes(value));
  const locationsChanged = locationInput !== (defaultValues?.preferred_locations ?? []).join(', ');

  async function save() {
    const rawData = getValues();
    const locations = locationInput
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

    const updates = {
      ...parsed.data,
      special_requirements: parsed.data.special_requirements || null,
      notes: parsed.data.notes || null,
    };

    const res = await updateTenant(tenant.id, updates);
    if (res.error) return res.error;
    if (onTenantUpdated) {
      onTenantUpdated({
        ...tenant,
        ...updates,
      });
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Tenant Lead"
      description="Update tenant criteria, budget ranges, pipeline status, and contact details."
      dirty={isDirty || selectionChanged || locationsChanged}
      onSave={save}
    >
      {/* Section: Contact Details & Status */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Lead Identity & Pipeline Status
        </h3>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-tenant-name">Tenant Name</Label>
            <Input id="edit-tenant-name" required {...register('name')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-tenant-contact">Phone</Label>
            <Input id="edit-tenant-contact" aria-describedby="edit-tenant-contact-help" required {...register('contact')} />
            <p id="edit-tenant-contact-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-tenant-status">Pipeline Stage</Label>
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
            <SelectTrigger id="edit-tenant-status">
              <SelectValue placeholder="Select pipeline stage" />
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
            <Label htmlFor="edit-budget-min">Min Budget (₹)</Label>
            <Input
              id="edit-budget-min"
              type="number"
              required
              {...register('budget_min', { valueAsNumber: true })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-budget-max">Max Budget (₹)</Label>
            <Input
              id="edit-budget-max"
              type="number"
              required
              {...register('budget_max', { valueAsNumber: true })}
            />
          </div>
        </div>
      </div>

      {/* Section: Property Requirements */}
      <div className="space-y-4 pt-2 border-t border-border">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Property Preferences
        </h3>

        <fieldset className="space-y-2">
          <legend className="text-[13px] font-medium whitespace-nowrap">Property types</legend>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {ALL_PROPERTY_TYPES.map((type) => {
              const isSelected = selectedTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleType(type)}
                  className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-muted text-muted-foreground border-border'
                      : 'bg-muted text-foreground border-transparent hover:bg-muted'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">Select all that apply.</p>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="edit-locations" className="flex items-center gap-1.5">
            Target localities
          </Label>
          <Input
            id="edit-locations"
            aria-describedby="edit-locations-help"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="e.g. Indiranagar, HSR Layout, Koramangala"
          />
          <p id="edit-locations-help" className="text-xs text-muted-foreground">Separate localities with commas.</p>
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
            <Label htmlFor="edit-furnishing-pref">Furnishing Preference</Label>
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
              <SelectTrigger id="edit-furnishing-pref">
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
            <Label htmlFor="edit-move-in-date">Target Move-in Date</Label>
            <Input
              id="edit-move-in-date"
              type="date"
              required
              {...register('move_in_date')}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-next-follow-up">Next follow-up (optional)</Label>
          <Input
            id="edit-next-follow-up"
            type="date"
            {...register('next_follow_up')}
          />
        </div>
      </div>

      {/* Section: Special Requirements & Notes */}
      <div className="space-y-4 pt-2 border-t border-border">
        <div className="space-y-2">
          <Label htmlFor="edit-special-reqs">Special Requirements</Label>
          <Input
            id="edit-special-reqs"
            placeholder="e.g. Pet-friendly, 2 car parking, bachelor-friendly, vegetarian"
            {...register('special_requirements')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-tenant-notes">Broker Notes (Optional)</Label>
          <Textarea
            id="edit-tenant-notes"
            placeholder="e.g. Client works at Tech Park, looking for quick move-in by weekend."
            {...register('notes')}
          />
        </div>
      </div>
    </FormSheet>
  );
}
