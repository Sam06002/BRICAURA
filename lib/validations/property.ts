import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';

export const propertyTypeSchema = z.enum([
  '1BHK',
  '2BHK',
  '3BHK',
  '4BHK',
  'Shop',
  'Office',
  'Warehouse',
  'Other',
]);

export const furnishingSchema = z.enum([
  'Unfurnished',
  'Semi-furnished',
  'Fully-furnished',
]);

export const propertyStatusSchema = z.enum([
  'Available',
  'Rented',
  'Under Discussion',
]);

export const photoSourceTypeSchema = z.enum([
  'Facebook',
  'WhatsApp',
  'Website',
  'Google Drive',
  'Other',
  'None',
]);

const propertyFieldsSchema = z.object({
  location: z.string().min(2, 'Location is required'),
  type: propertyTypeSchema,
  rent: z.number().positive('Rent must be greater than 0'),
  deposit: z.number().min(0, 'Deposit must be 0 or positive'),
  furnishing: furnishingSchema,
  amenities: z.array(z.string()).default([]),
  available_from: z.iso.date('Enter a valid availability date'),
  is_immediate: z.boolean().default(false),
  owner_id: z.string().uuid().nullable().optional(),
  owner_name: z.string().min(2, 'Owner name is required'),
  owner_contact: z.string().min(10, 'Valid contact number is required').transform(normalizePhone),
  photos: z.array(z.string()).default([]),
  photo_source_type: photoSourceTypeSchema.default('None'),
  photo_link: z.url({ protocol: /^https?$/ }).nullable().optional(),
  status: propertyStatusSchema.default('Available'),
  notes: z.string().nullable().optional(),
});

function validAvailability(property: { is_immediate?: boolean; available_from?: string }) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return !property.is_immediate || !property.available_from || property.available_from <= today;
}

const availabilityError = { path: ['available_from'], message: 'Choose today or an earlier date for immediate availability' };
export const propertyFormSchema = propertyFieldsSchema.refine(validAvailability, availabilityError);
export const propertyUpdateSchema = propertyFieldsSchema.partial().refine(validAvailability, availabilityError);

export type PropertyFormData = z.infer<typeof propertyFormSchema>;
