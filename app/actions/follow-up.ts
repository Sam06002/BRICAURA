'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { databaseActionError } from '@/lib/supabase/action-error';

export async function saveFollowUp(form: FormData): Promise<{ error?: string; message?: string }> {
  const record = z.object({
    kind: z.enum(['tenants', 'properties']),
    id: z.uuid(),
    intent: z.enum(['contact', 'visit']),
  }).safeParse({ kind: form.get('kind'), id: form.get('id'), intent: form.get('intent') });
  if (!record.success) return { error: 'The record could not be identified.' };

  const { kind, id, intent } = record.data;
  const visit = form.get('visit');
  if (intent === 'visit' && visit !== '' && !z.iso.date().safeParse(visit).success) {
    return { error: 'Enter a valid visit date.' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sign in to update follow-up activity.' };

  const update = intent === 'contact' ? { last_contact_at: new Date().toISOString() } : { visit_on: visit ? String(visit) : null };
  const { data, error } = await supabase.from(kind).update(update).eq('id', id).eq('created_by', user.id).select('id').maybeSingle();
  if (error) return databaseActionError(kind + '.followUp', error);
  if (!data) return { error: 'The record could not be found.' };

  revalidatePath('/dashboard');
  revalidatePath('/' + kind + '/' + id);
  return { message: intent === 'contact' ? 'Contact recorded.' : 'Visit date saved.' };
}
