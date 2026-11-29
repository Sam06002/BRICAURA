'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { ownerFormSchema, type OwnerFormData } from '@/lib/validations/owner';
import { createOwner } from '@/app/actions/owners';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { UserPlus, Loader2 } from 'lucide-react';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { register, handleSubmit, reset } = useForm<OwnerFormData>({
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      notes: '',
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

    const res = await createOwner({
      name: parsed.data.name.trim(),
      phone: parsed.data.phone.trim(),
      email: parsed.data.email || null,
      notes: parsed.data.notes || null,
    });

    setIsSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else if (res.data) {
      reset();
      setOpen(false);
      router.refresh();
      if (onOwnerAdded) onOwnerAdded(res.data);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && <DialogTrigger
        render={
          <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
            <UserPlus className="w-4 h-4" />
            Add Owner
          </Button>
        }
      />}
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Add Property Owner</DialogTitle>
          <DialogDescription>
            Save landlord contact details once and reuse them across multiple properties.
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="p-3 text-xs bg-muted text-muted-foreground rounded-md border border-border">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="owner-name">Owner Full Name</Label>
            <Input id="owner-name" placeholder="e.g. Rajesh Kumar" required {...register('name')} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="owner-phone">Phone / WhatsApp Number</Label>
            <Input id="owner-phone" placeholder="e.g. +91 9876543210" required {...register('phone')} />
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

          <DialogFooter className="pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Owner'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

