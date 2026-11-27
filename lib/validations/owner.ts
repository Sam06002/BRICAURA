import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';

export const ownerFormSchema = z.object({
  name: z.string().min(2, 'Owner name is required'),
  phone: z.string().min(10, 'Valid phone number is required').transform(normalizePhone),
  email: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || val.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()),
      'Please enter a valid email address'
    )
    .transform((val) => (val && val.trim() !== '' ? val.trim() : null)),
  notes: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val && val.trim() !== '' ? val.trim() : null)),
});

export type OwnerFormData = z.infer<typeof ownerFormSchema>;

