'use client';

import { PropertyFormSheet } from './property-form-sheet';
import type { Property } from '@/types';

interface EditPropertyDialogProps {
  property: Property;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPropertyUpdated?: (updated: Property) => void;
}

export function EditPropertyDialog(props: EditPropertyDialogProps) {
  return <PropertyFormSheet key={props.property.id} {...props} />;
}
