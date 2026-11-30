'use client';

import { useForm } from 'react-hook-form';
import { ownerFormSchema, type OwnerFormData } from '@/lib/validations/owner';
import { updateOwner } from '@/app/actions/owners';
import { FormSheet } from '@/components/form-sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Owner } from '@/types';

interface EditOwnerDialogProps {
  owner: Owner;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOwnerUpdated?: (updated: Owner) => void;
}

export function EditOwnerDialog({
  owner,
  open,
  onOpenChange,
  onOwnerUpdated,
}: EditOwnerDialogProps) {

  const { register, getValues, formState: { isDirty } } = useForm<OwnerFormData>({
    defaultValues: {
      name: owner.name,
      phone: owner.phone,
      email: owner.email || '',
      notes: owner.notes || '',
    },
  });

  async function save() {
    const rawData = getValues();
    const parsed = ownerFormSchema.safeParse(rawData);
    if (!parsed.success) {
      return parsed.error.issues[0]?.message || 'Validation error';
    }

    const updates = {
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      email: parsed.data.email || null,
      notes: parsed.data.notes || null,
    };

    const res = await updateOwner(owner.id, updates);
    if (res.error) return res.error;
    if (onOwnerUpdated) {
      onOwnerUpdated({
        ...owner,
        ...updates,
      });
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Property Owner"
      description="Updating name or phone automatically syncs across linked property listings."
      dirty={isDirty}
      onSave={save}
    >
      <div className="space-y-2">
        <Label htmlFor="edit-owner-name">Owner Full Name</Label>
        <Input id="edit-owner-name" required {...register('name')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-owner-phone">Phone</Label>
        <Input id="edit-owner-phone" aria-describedby="edit-owner-phone-help" required {...register('phone')} />
        <p id="edit-owner-phone-help" className="text-xs text-muted-foreground">Use a phone or WhatsApp number.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-owner-email">Email Address (Optional)</Label>
        <Input id="edit-owner-email" type="email" {...register('email')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-owner-notes">Notes (Optional)</Label>
        <Textarea id="edit-owner-notes" {...register('notes')} />
      </div>
    </FormSheet>
  );
}
