'use server';

import { propertyFormSchema, propertyUpdateSchema } from '@/lib/validations/property';
import { readAllPages } from '@/lib/supabase/read-all-pages';
import { databaseActionError } from '@/lib/supabase/action-error';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { Property, PropertyInsert } from '@/types';

export async function getProperties() {
  const supabase = await createClient();
  return readAllPages<Property>('properties', (from, to) => supabase
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, to));
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('Error fetching properties:', error.code);
    throw new Error('Unable to load properties.');
  }
  if (!data) return null;

  return data as Property;
}

export async function createProperty(payload: Omit<PropertyInsert, 'created_by'>): Promise<{ data?: Property; error?: string }> {
  const parsed = propertyFormSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  payload = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Authentication required' };
  }

  const { data, error } = await supabase
    .from('properties')
    .insert([
      {
        ...payload,
        created_by: user.id,
      },
    ])
    .select()
    .single();

  if (error) {
    return databaseActionError('properties.create', error);
  }

  revalidatePath('/properties');
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { data: data as Property };
}

export async function updateProperty(id: string, updates: Partial<Property>): Promise<{ success?: boolean; error?: string }> {
  const parsed = propertyUpdateSchema.safeParse(updates);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Zod can apply defaults for omitted fields even on a partial schema.
  updates = Object.fromEntries(
    Object.entries(parsed.data).filter(([field]) => Object.hasOwn(updates, field))
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('properties')
    .update(updates)
    .eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('properties.update', error);
  }

  if (!data) return { error: 'Property could not be found.' };

  revalidatePath('/properties');
  revalidatePath(`/properties/${id}`);
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}

export async function deleteProperty(id: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('properties').delete().eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('properties.delete', error);
  }

  if (!data) return { error: 'Property could not be found.' };

  revalidatePath('/properties');
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}
