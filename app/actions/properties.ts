'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { Owner, Property, PropertyInsert } from '@/types';

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 0 ? digits : phone.trim().toLowerCase();
}

async function resolveOwnerForProperty(
  userId: string,
  ownerId: string | null | undefined,
  ownerName: string,
  ownerContact: string
): Promise<{ owner_id: string | null; owner_name: string; owner_contact: string }> {
  const supabase = await createClient();

  if (ownerId) {
    const { data } = await supabase
      .from('owners')
      .select('id, name, phone')
      .eq('id', ownerId)
      .maybeSingle();

    if (data) {
      const owner = data as Pick<Owner, 'id' | 'name' | 'phone'>;
      return {
        owner_id: owner.id,
        owner_name: owner.name,
        owner_contact: owner.phone,
      };
    }
  }

  // Try matching by normalized phone before creating a new owner record
  const targetPhone = normalizePhone(ownerContact);
  const { data: existingOwners } = await supabase
    .from('owners')
    .select('id, name, phone');

  const matched = (existingOwners as Array<Pick<Owner, 'id' | 'name' | 'phone'>> | null)?.find(
    (o) => normalizePhone(o.phone) === targetPhone
  );

  if (matched) {
    return {
      owner_id: matched.id,
      owner_name: matched.name,
      owner_contact: matched.phone,
    };
  }

  const { data: createdOwner, error: createOwnerError } = await supabase
    .from('owners')
    .insert([
      {
        name: ownerName.trim(),
        phone: ownerContact.trim(),
        created_by: userId,
      },
    ])
    .select('id, name, phone')
    .single();

  if (createOwnerError || !createdOwner) {
    return {
      owner_id: null,
      owner_name: ownerName.trim(),
      owner_contact: ownerContact.trim(),
    };
  }

  const owner = createdOwner as Pick<Owner, 'id' | 'name' | 'phone'>;
  return {
    owner_id: owner.id,
    owner_name: owner.name,
    owner_contact: owner.phone,
  };
}

export async function getProperties() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching properties:', error);
    return [];
  }

  return (data as Property[]) || [];
}

export async function getPropertyById(id: string): Promise<Property | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as Property;
}

export async function createProperty(payload: Omit<PropertyInsert, 'created_by'>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Authentication required' };
  }

  const resolvedOwner = await resolveOwnerForProperty(
    user.id,
    payload.owner_id,
    payload.owner_name,
    payload.owner_contact
  );

  const { data, error } = await supabase
    .from('properties')
    .insert([
      {
        ...payload,
        owner_id: resolvedOwner.owner_id,
        owner_name: resolvedOwner.owner_name,
        owner_contact: resolvedOwner.owner_contact,
        created_by: user.id,
      },
    ])
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/properties');
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { data: data as Property };
}

export async function updateProperty(id: string, updates: Partial<Property>) {
  const supabase = await createClient();
  let finalUpdates: Partial<Property> = { ...updates };

  // Only resolve/sync owner if owner fields were part of the update
  if (
    updates.owner_id !== undefined ||
    updates.owner_name !== undefined ||
    updates.owner_contact !== undefined
  ) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user && updates.owner_name && updates.owner_contact) {
      const resolvedOwner = await resolveOwnerForProperty(
        user.id,
        updates.owner_id,
        updates.owner_name,
        updates.owner_contact
      );
      finalUpdates = {
        ...finalUpdates,
        owner_id: resolvedOwner.owner_id,
        owner_name: resolvedOwner.owner_name,
        owner_contact: resolvedOwner.owner_contact,
      };
    }
  }

  const { error } = await supabase
    .from('properties')
    .update(finalUpdates)
    .eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/properties');
  revalidatePath(`/properties/${id}`);
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}

export async function deleteProperty(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from('properties').delete().eq('id', id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/properties');
  revalidatePath('/owners');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}
