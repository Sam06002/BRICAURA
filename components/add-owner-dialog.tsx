'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { ownerFormSchema, type OwnerFormData } from '@/lib/validations/owner';
import { createOwner } from '@/app/actions/owners';
import { FormSheet } from '@/components/form-sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { UserPlus } from 'lucide-react';
import type { Owner } from '@/types';

interface AddOwnerDialogProps {
  controlledOpen?: boolean;
  onControlledOpenChange?: (open: boolean) => void;
  onOwnerAdded?: (owner: Owner) => void;
}

export function AddOwnerDialog({ onOwnerAdded, controlledOpen, onControlledOpenChange }: AddOwnerDialogProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onControlledOpenChange ?? setInternalOpen;

  const { register, getValues, reset, formState: { isDirty } } = useForm<OwnerFormData>({
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      notes: '',
    },
  });

  function resetDraft() {
    reset();
  }

  async function save() {
    const rawData = getValues();
    const parsed = ownerFormSchema.safeParse(rawData);
    if (!parsed.success) {
      return parsed.error.issues[0]?.message || 'Validation error';
    }

    const res = await createOwner({
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      email: parsed.data.email || null,
      notes: parsed.data.notes || null,
    });

    if (res.error) return res.error;
    if (!res.data) return 'Could not save the owner. Try again.';
    router.refresh();
    if (onOwnerAdded) onOwnerAdded(res.data);
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={next => {
        if (!next) resetDraft();
        setOpen(next);
      }}
      onAddAnother={resetDraft}
      title="Add Property Owner"
      description="Save landlord contact details once and reuse them across multiple properties."
      dirty={isDirty}
      onSave={save}
      trigger={controlledOpen === undefined ? (
        <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
          <UserPlus className="w-4 h-4" />
          Add Owner
        </Button>
      ) : undefined}
    >
      <div className="space-y-2">
        <Label htmlFor="owner-name">Owner Full Name</Label>
        <Input id="owner-name" placeholder="e.g. Rajesh Kumar" required {...register('name')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="owner-phone">Phone</Label>
        <Input id="owner-phone" aria-describedby="owner-phone-help" placeholder="e.g. +91 9876543210" required {...register('phone')} />
        <p id="owner-phone-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="owner-email">Email Address (Optional)</Label>
        <Input id="owner-email" type="email" placeholder="owner@example.com" {...register('email')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="owner-notes">Notes (Optional)</Label>
        <Textarea
          id="owner-notes"
          placeholder="e.g. Prefers family tenants, available after 6 PM for calls."
          {...register('notes')}
        />
      </div>
    </FormSheet>
  );
}
