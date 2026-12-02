'use client';

import { useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PropertyFormSheet } from './property-form-sheet';
import type { Owner } from '@/types';

interface AddPropertyDialogProps {
  controlledOpen?: boolean;
  onControlledOpenChange?: (open: boolean) => void;
  owners?: Owner[];
  onPropertyAdded?: () => void;
}

export function AddPropertyDialog({ owners, onPropertyAdded, controlledOpen, onControlledOpenChange }: AddPropertyDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  return (
    <PropertyFormSheet open={open} owners={owners}
      onOpenChange={onControlledOpenChange ?? setInternalOpen} onPropertyAdded={onPropertyAdded}
      trigger={controlledOpen === undefined ? <Button><PlusCircle />Add Property</Button> : undefined}
    />
  );
}
