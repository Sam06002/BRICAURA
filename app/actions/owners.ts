'use server';

import { ownerFormSchema } from '@/lib/validations/owner';
import { readAllPages } from '@/lib/supabase/read-all-pages';
import { databaseActionError } from '@/lib/supabase/action-error';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { Owner, OwnerInsert, OwnerWithStats, Property } from '@/types';

export async function getOwners(): Promise<Owner[]> {
  const supabase = await createClient();
  return readAllPages<Owner>('owners', (from, to) => supabase
    .from('owners')
    .select('*')
    .order('name')
    .order('id')
    .range(from, to));
}

export async function getOwnersWithStats(): Promise<OwnerWithStats[]> {
  const supabase = await createClient();

  const [owners, properties] = await Promise.all([
    readAllPages<Owner>('owners', (from, to) => supabase.from('owners').select('*')
      .order('created_at', { ascending: false }).order('id').range(from, to)),
    readAllPages<Pick<Property, 'owner_id' | 'status'>>('owner property counts', (from, to) => supabase
      .from('properties').select('owner_id, status').order('id').range(from, to)),
  ]);

  const countsByOwner = new Map<string, { total: number; available: number }>();
  for (const prop of properties) {
    if (!prop.owner_id) continue;
    const current = countsByOwner.get(prop.owner_id) ?? { total: 0, available: 0 };
    current.total += 1;
    if (prop.status === 'Available') {
      current.available += 1;
    }
    countsByOwner.set(prop.owner_id, current);
  }

  return owners.map((owner) => {
    const counts = countsByOwner.get(owner.id) ?? { total: 0, available: 0 };
    return {
      ...owner,
      property_count: counts.total,
      available_count: counts.available,
    };
  });
}

export async function getOwnerById(
  id: string
): Promise<{ owner: Owner; properties: Property[] } | null> {
  const supabase = await createClient();

  const [ownerRes, propertiesRes] = await Promise.all([
    supabase.from('owners').select('*').eq('id', id).maybeSingle(),
    supabase
      .from('properties')
      .select('*')
      .eq('owner_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (ownerRes.error || propertiesRes.error) {
    console.error('Error fetching owner details:', ownerRes.error?.code ?? propertiesRes.error?.code);
    throw new Error('Unable to load owner details.');
  }
  if (!ownerRes.data) return null;

  return {
    owner: ownerRes.data as Owner,
    properties: (propertiesRes.data as Property[]) || [],
  };
}

export async function createOwner(payload: Omit<OwnerInsert, 'created_by'>): Promise<{ data?: Owner; error?: string }> {
  const parsed = ownerFormSchema.safeParse(payload);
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
    .from('owners')
    .insert([
      {
        ...payload,
        created_by: user.id,
      },
    ])
    .select()
    .single();

  if (error) {
    return databaseActionError('owners.create', error, { '23505': 'An owner with this phone number already exists.' });
  }

  revalidatePath('/owners');
  revalidatePath('/properties');
  return { data: data as Owner };
}

export async function updateOwner(id: string, updates: Partial<Owner>): Promise<{ success?: boolean; error?: string }> {
  const parsed = ownerFormSchema.partial().safeParse(updates);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Zod can apply defaults for omitted fields even on a partial schema.
  updates = Object.fromEntries(
    Object.entries(parsed.data).filter(([field]) => Object.hasOwn(updates, field))
  );

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('owners')
    .update(updates)
    .eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('owners.update', error, { '23505': 'An owner with this phone number already exists.' });
  }

  if (!data) return { error: 'Owner could not be found.' };

  revalidatePath('/owners');
  revalidatePath(`/owners/${id}`);
  revalidatePath('/properties');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function deleteOwner(id: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('owners').delete().eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('owners.delete', error);
  }

  if (!data) return { error: 'Owner could not be found.' };

  revalidatePath('/owners');
  revalidatePath('/properties');
  return { success: true };
}

