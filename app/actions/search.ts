'use server';

import { createClient } from '@/lib/supabase/server';

export async function searchWorkspace(query: string) {
  if (typeof query !== 'string') return [];
  const term = query.trim().slice(0, 80);
  if (term.length < 2) return [];
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const pattern = '%' + term.replace(/[\\%_]/g, '\\$&') + '%';
  const [properties, owners, tenants] = await Promise.all([
    supabase.from('properties').select('id, location, type').eq('created_by', user.id).ilike('location', pattern).order('location').limit(6),
    supabase.from('owners').select('id, name').eq('created_by', user.id).ilike('name', pattern).order('name').limit(6),
    supabase.from('tenants').select('id, name').eq('created_by', user.id).ilike('name', pattern).order('name').limit(6),
  ]);
  const errors = [properties.error, owners.error, tenants.error].filter(error => error !== null);
  if (errors.length) {
    console.error('workspace_search_failed', { codes: errors.map(error => error.code) });
    throw new Error('Search is temporarily unavailable.');
  }
  return [
    ...(properties.data ?? []).map(row => ({ label: row.type + ' in ' + row.location, href: '/properties/' + row.id, group: 'Property' })),
    ...(owners.data ?? []).map(row => ({ label: row.name, href: '/owners/' + row.id, group: 'Owner' })),
    ...(tenants.data ?? []).map(row => ({ label: row.name, href: '/tenants/' + row.id, group: 'Tenant' })),
  ];
}
