'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { Owner, OwnerInsert, OwnerWithStats, Property } from '@/types';

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 0 ? digits : phone.trim().toLowerCase();
}

export async function getOwners(): Promise<Owner[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('owners')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching owners:', error);
    return [];
  }

  return (data as Owner[]) || [];
}

export async function getOwnersWithStats(): Promise<OwnerWithStats[]> {
  const supabase = await createClient();

  const [ownersRes, propertiesRes] = await Promise.all([
    supabase.from('owners').select('*').order('created_at', { ascending: false }),
    supabase.from('properties').select('id, owner_id, status'),
  ]);

  if (ownersRes.error) {
    console.error('Error fetching owners:', ownersRes.error);
    return [];
  }

  const owners = (ownersRes.data as Owner[]) || [];
  const properties = (propertiesRes.data as Array<{ id: string; owner_id: string | null; status: string }>) || [];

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

  if (ownerRes.error || !ownerRes.data) {
    return null;
  }

  return {
    owner: ownerRes.data as Owner,
    properties: (propertiesRes.data as Property[]) || [],
  };
}

export async function createOwner(payload: Omit<OwnerInsert, 'created_by'>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Authentication required' };
  }

  // Duplicate check by normalized phone for this user
  const targetPhone = normalizePhone(payload.phone);
  const { data: existingOwners } = await supabase.from('owners').select('id, phone');
  const duplicate = (existingOwners as Array<{ id: string; phone: string }> | null)?.find(
    (o) => normalizePhone(o.phone) === targetPhone
  );

  if (duplicate) {
    return { error: 'An owner with this phone number already exists.' };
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
    return { error: error.message };
  }

  revalidatePath('/owners');
  revalidatePath('/properties');
  return { data: data as Owner };
}

export async function updateOwner(id: string, updates: Partial<Owner>) {
  const supabase = await createClient();

  if (updates.phone) {
    const targetPhone = normalizePhone(updates.phone);
    const { data: existingOwners } = await supabase
      .from('owners')
      .select('id, phone')
      .neq('id', id);

    const duplicate = (existingOwners as Array<{ id: string; phone: string }> | null)?.find(
      (o) => normalizePhone(o.phone) === targetPhone
    );

    if (duplicate) {
      return { error: 'Another owner with this phone number already exists.' };
    }
  }

  const { error } = await supabase
    .from('owners')
    .update(updates)
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  // Keep denormalized owner_name and owner_contact on linked properties in sync
  const propertySync: Partial<Property> = {};
  if (updates.name !== undefined) propertySync.owner_name = updates.name;
  if (updates.phone !== undefined) propertySync.owner_contact = updates.phone;

  if (Object.keys(propertySync).length > 0) {
    await supabase
      .from('properties')
      .update(propertySync)
      .eq('owner_id', id);
  }

  revalidatePath('/owners');
  revalidatePath(`/owners/${id}`);
  revalidatePath('/properties');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function deleteOwner(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('owners').delete().eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/owners');
  revalidatePath('/properties');
  return { success: true };
}

