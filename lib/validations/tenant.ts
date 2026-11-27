import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';
import { propertyTypeSchema } from './property';

export const tenantStatusSchema = z.enum([
  'New',
  'Site Visit Done',
  'Negotiating',
  'Closed',
  'Lost',
]);

export const furnishingPreferenceSchema = z.enum([
  'Unfurnished',
  'Semi-furnished',
  'Fully-furnished',
  'Any',
]);

export const tenantFieldsSchema = z.object({
  name: z.string().min(2, 'Tenant name is required'),
  contact: z.string().min(10, 'Valid contact number is required').transform(normalizePhone),
  budget_min: z.number().min(0, 'Minimum budget must be positive'),
  budget_max: z.number().min(0, 'Maximum budget must be positive'),
  preferred_locations: z.array(z.string()).min(1, 'At least one preferred location is required'),
  preferred_type: z.array(propertyTypeSchema).min(1, 'At least one property type is required'),
  furnishing_preference: furnishingPreferenceSchema.default('Any'),
  move_in_date: z.iso.date('Enter a valid move-in date'),
  next_follow_up: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || val === '' || z.iso.date().safeParse(val).success,
      'Follow-up date must be in YYYY-MM-DD format'
    )
    .transform((val) => (val && val.trim() !== '' ? val.trim() : null)),
  special_requirements: z.string().nullable().optional(),
  status: tenantStatusSchema.default('New'),
  notes: z.string().nullable().optional(),
});

export const tenantFormSchema = tenantFieldsSchema.refine(
  tenant => tenant.budget_max >= tenant.budget_min,
  { path: ['budget_max'], message: 'Maximum budget must be at least the minimum budget' },
);

export const tenantUpdateSchema = tenantFieldsSchema.partial().refine(
  tenant => tenant.budget_min === undefined || tenant.budget_max === undefined || tenant.budget_max >= tenant.budget_min,
  { path: ['budget_max'], message: 'Maximum budget must be at least the minimum budget' },
);

export type TenantFormData = z.infer<typeof tenantFormSchema>;
