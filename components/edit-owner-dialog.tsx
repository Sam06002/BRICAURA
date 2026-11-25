'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ownerFormSchema, type OwnerFormData } from '@/lib/validations/owner';
import { updateOwner } from '@/app/actions/owners';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { register, handleSubmit } = useForm<OwnerFormData>({
    defaultValues: {
      name: owner.name,
      phone: owner.phone,
      email: owner.email || '',
      notes: owner.notes || '',
    },
  });

  const onSubmit = async (rawData: Record<string, unknown>) => {
    setIsSubmitting(true);
    setErrorMsg(null);

    const parsed = ownerFormSchema.safeParse(rawData);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Validation error');
      setIsSubmitting(false);
      return;
    }

    const updates = {
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      email: parsed.data.email || null,
      notes: parsed.data.notes || null,
    };

    const res = await updateOwner(owner.id, updates);
    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      onOpenChange(false);
      if (onOwnerUpdated) {
        onOwnerUpdated({
          ...owner,
          ...updates,
        });
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Edit Property Owner</DialogTitle>
          <DialogDescription>
            Updating name or phone automatically syncs across linked property listings.
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 rounded-lg border border-rose-200 dark:border-rose-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="edit-owner-name">Owner Full Name</Label>
            <Input id="edit-owner-name" required {...register('name')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-owner-phone">Phone / WhatsApp Number</Label>
            <Input id="edit-owner-phone" required {...register('phone')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-owner-email">Email Address (Optional)</Label>
            <Input id="edit-owner-email" type="email" {...register('email')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-owner-notes">Notes (Optional)</Label>
            <Textarea id="edit-owner-notes" {...register('notes')} />
          </div>

          <DialogFooter className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

