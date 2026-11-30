'use client';

import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { propertyFormSchema, type PropertyFormData } from '@/lib/validations/property';
import { updateProperty } from '@/app/actions/properties';
import { getOwners } from '@/app/actions/owners';
import { FormSheet } from '@/components/form-sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Owner, Property, PropertyType, FurnishingType, PropertyStatus, PhotoSourceType } from '@/types';

interface EditPropertyDialogProps {
  property: Property;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPropertyUpdated?: (updated: Property) => void;
}

const COMMON_AMENITIES = ['Lift', 'Car Parking', 'Power Backup', '24x7 Security', 'Gym', 'Balcony', 'Gated Community'];

export function EditPropertyDialog({
  property,
  open,
  onOpenChange,
  onPropertyUpdated,
}: EditPropertyDialogProps) {
  const [selectedSource, setSelectedSource] = useState<PhotoSourceType>(property.photo_source_type || 'None');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(property.amenities || []);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>(property.owner_id || '__NEW__');

  useEffect(() => {
    if (open) {
      getOwners().then(setOwners);
    }
  }, [open]);

  const {
    register,
    getValues,
    formState: { isDirty, defaultValues },
    control,
    setValue,
  } = useForm<PropertyFormData>({
    defaultValues: {
      location: property.location,
      type: property.type,
      rent: Number(property.rent),
      deposit: Number(property.deposit),
      furnishing: property.furnishing,
      amenities: property.amenities || [],
      available_from: property.available_from,
      is_immediate: property.is_immediate ?? false,
      owner_id: property.owner_id ?? null,
      owner_name: property.owner_name,
      owner_contact: property.owner_contact,
      photos: property.photos || [],
      photo_source_type: property.photo_source_type || 'None',
      photo_link: property.photo_link || '',
      status: property.status,
      notes: property.notes || '',
    },
  });

  const toggleAmenity = (amenity: string) => {
    const updated = selectedAmenities.includes(amenity)
      ? selectedAmenities.filter((a) => a !== amenity)
      : [...selectedAmenities, amenity];
    setSelectedAmenities(updated);
  };

  const getPlaceholder = (source: PhotoSourceType) => {
    switch (source) {
      case 'Facebook':
        return 'e.g. https://facebook.com/marketplace/item/123456...';
      case 'WhatsApp':
        return 'e.g. Ask owner on WhatsApp / catalog link';
      case 'Google Drive':
        return 'e.g. https://drive.google.com/drive/folders/...';
      case 'Website':
        return 'e.g. https://myagency.com/properties/flat-102';
      case 'Other':
        return 'e.g. Dropbox / Telegram album link';
      default:
        return 'Link or note where photos are saved (optional)';
    }
  };

  const [type, furnishing, status] = useWatch({ control, name: ['type', 'furnishing', 'status'] });

  const initialSelection = defaultValues?.amenities ?? [];
  const selectionChanged = selectedAmenities.length !== initialSelection.length || selectedAmenities.some(value => !initialSelection.includes(value));

  async function save() {
    const rawData = getValues();
    const parsed = propertyFormSchema.safeParse({
      ...rawData,
      rent: Number(rawData.rent),
      deposit: Number(rawData.deposit),
      amenities: selectedAmenities,
      owner_id: selectedOwnerId !== '__NEW__' ? selectedOwnerId : null,
      photo_source_type: selectedSource,
      photo_link: (rawData.photo_link as string)?.trim() || null,
    });

    if (!parsed.success) {
      return parsed.error.issues[0]?.message || 'Validation error';
    }

    const updates = {
      ...parsed.data,
      notes: parsed.data.notes || null,
      photo_link: parsed.data.photo_link || null,
    };

    const res = await updateProperty(property.id, updates);
    if (res.error) return res.error;
    if (onPropertyUpdated) {
      onPropertyUpdated({
        ...property,
        ...updates,
      });
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Property"
      description="Update pricing, specifications, owner contact, and photo references."
      dirty={isDirty || selectionChanged}
      onSave={save}
    >
      {/* Section: Basic Information */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Property Specifications
        </h3>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-type">Property Type</Label>
            <Select value={type} onValueChange={(val) => { if (val) setValue('type', val as PropertyType, { shouldDirty: true }); }}>
              <SelectTrigger id="edit-type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {['1BHK', '2BHK', '3BHK', '4BHK', 'Shop', 'Office', 'Warehouse', 'Other'].map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-furnishing">Furnishing</Label>
            <Select value={furnishing} onValueChange={(val) => { if (val) setValue('furnishing', val as FurnishingType, { shouldDirty: true }); }}>
              <SelectTrigger id="edit-furnishing">
                <SelectValue placeholder="Select furnishing" />
              </SelectTrigger>
              <SelectContent>
                {['Unfurnished', 'Semi-furnished', 'Fully-furnished'].map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-location">Location / Address</Label>
          <Input
            id="edit-location"
            required
            {...register('location')}
          />
        </div>
      </div>

      {/* Section: Pricing & Availability */}
      <div className="space-y-4 pt-2 border-t border-border">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Pricing & Schedule
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-rent">Monthly Rent (₹)</Label>
            <Input id="edit-rent" type="number" required {...register('rent', { valueAsNumber: true })} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-deposit">Security Deposit (₹)</Label>
            <Input id="edit-deposit" type="number" required {...register('deposit', { valueAsNumber: true })} />
          </div>
        </div>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-available_from">Available From</Label>
            <Input id="edit-available_from" type="date" required {...register('available_from')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-status">Listing Status</Label>
            <Select value={status} onValueChange={(val) => { if (val) setValue('status', val as PropertyStatus, { shouldDirty: true }); }}>
              <SelectTrigger id="edit-status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {['Available', 'Rented', 'Under Discussion'].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Section: Amenities */}
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-[13px] font-medium whitespace-nowrap">Amenities</legend>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {COMMON_AMENITIES.map((amenity) => {
            const isSelected = selectedAmenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleAmenity(amenity)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  isSelected
                    ? 'bg-muted text-muted-foreground border-border'
                    : 'bg-muted text-muted-foreground border-transparent hover:bg-muted'
                }`}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Section: Photo Reference */}
      <div className="space-y-4 pt-2 border-t border-border bg-background p-4 rounded-md border">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Photo Reference
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Link where property photos are hosted (Facebook Marketplace, WhatsApp, Google Drive, or agency website).
        </p>

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-photo_source_type">Photo Source</Label>
            <Select
              value={selectedSource}
              onValueChange={(val) => {
                if (val) {
                  const src = val as PhotoSourceType;
                  setSelectedSource(src);
                  setValue('photo_source_type', src, { shouldDirty: true });
                }
              }}
            >
              <SelectTrigger id="edit-photo_source_type">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                {(['None', 'Facebook', 'WhatsApp', 'Google Drive', 'Website', 'Other'] as PhotoSourceType[]).map((src) => (
                  <SelectItem key={src} value={src}>
                    {src}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-photo_link" className="flex items-center gap-1.5">
              Photo reference
            </Label>
            <Input
              id="edit-photo_link"
              placeholder={getPlaceholder(selectedSource)}
              {...register('photo_link')}
            />
          </div>
        </div>
      </div>

      {/* Section: Owner Information */}
      <div className="space-y-4 pt-2 border-t border-border">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Owner Details
        </h3>

        {owners.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="edit-existing-owner-select">Linked Owner</Label>
            <Select
              value={selectedOwnerId}
              onValueChange={(val) => {
                if (!val) return;
                setSelectedOwnerId(val);
                if (val === '__NEW__') {
                  setValue('owner_id', null, { shouldDirty: true });
                } else {
                  const found = owners.find((o) => o.id === val);
                  if (found) {
                    setValue('owner_id', found.id, { shouldDirty: true });
                    setValue('owner_name', found.name, { shouldDirty: true });
                    setValue('owner_contact', found.phone, { shouldDirty: true });
                  }
                }
              }}
            >
              <SelectTrigger id="edit-existing-owner-select">
                <SelectValue placeholder="Choose owner" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__NEW__">+ Create / match new owner</SelectItem>
                {owners.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name} ({o.phone})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="grid gap-4">
          <div className="space-y-2">
            <Label htmlFor="edit-owner_name">Owner Name</Label>
            <Input
              id="edit-owner_name"
              required
              readOnly={selectedOwnerId !== '__NEW__'}
              className={selectedOwnerId !== '__NEW__' ? 'bg-background text-muted-foreground' : ''}
              {...register('owner_name')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-owner_contact">Phone</Label>
            <Input
              id="edit-owner_contact"
              aria-describedby="edit-owner_contact-help"
              required
              readOnly={selectedOwnerId !== '__NEW__'}
              className={selectedOwnerId !== '__NEW__' ? 'bg-background text-muted-foreground' : ''}
              {...register('owner_contact')}
            />
            <p id="edit-owner_contact-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
          </div>
        </div>
      </div>

      {/* Section: Notes */}
      <div className="space-y-2 pt-2 border-t border-border">
        <Label htmlFor="edit-notes">Broker Notes (Optional)</Label>
        <Textarea
          id="edit-notes"
          {...register('notes')}
        />
      </div>
    </FormSheet>
  );
}
