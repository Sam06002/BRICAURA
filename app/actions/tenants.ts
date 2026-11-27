'use server';

import { tenantFormSchema, tenantUpdateSchema } from '@/lib/validations/tenant';
import { readAllPages } from '@/lib/supabase/read-all-pages';
import { databaseActionError } from '@/lib/supabase/action-error';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { Tenant, TenantInsert } from '@/types';

export async function getTenants() {
  const supabase = await createClient();
  return readAllPages<Tenant>('tenants', (from, to) => supabase
    .from('tenants')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, to));
}

export async function getTenantById(id: string): Promise<Tenant | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tenants')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    console.error('Error fetching tenants:', error.code);
    throw new Error('Unable to load tenants.');
  }
  if (!data) return null;

  return data as Tenant;
}

export async function createTenant(payload: Omit<TenantInsert, 'created_by'>): Promise<{ data?: Tenant; error?: string }> {
  const parsed = tenantFormSchema.safeParse(payload);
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
    .from('tenants')
    .insert([
      {
        ...payload,
        created_by: user.id,
      },
    ])
    .select()
    .single();

  if (error) {
    return databaseActionError('tenants.create', error);
  }

  revalidatePath('/tenants');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { data: data as Tenant };
}

export async function updateTenant(id: string, updates: Partial<Tenant>): Promise<{ success?: boolean; error?: string }> {
  const parsed = tenantUpdateSchema.safeParse(updates);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Zod can apply defaults for omitted fields even on a partial schema.
  updates = Object.fromEntries(
    Object.entries(parsed.data).filter(([field]) => Object.hasOwn(updates, field))
  );

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('tenants')
    .update(updates)
    .eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('tenants.update', error);
  }

  if (!data) return { error: 'Tenant could not be found.' };

  revalidatePath('/tenants');
  revalidatePath(`/tenants/${id}`);
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}

export async function deleteTenant(id: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('tenants').delete().eq('id', id).select('id').maybeSingle();

  if (error) {
    return databaseActionError('tenants.delete', error);
  }

  if (!data) return { error: 'Tenant could not be found.' };

  revalidatePath('/tenants');
  revalidatePath(`/tenants/${id}`);
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  return { success: true };
}
