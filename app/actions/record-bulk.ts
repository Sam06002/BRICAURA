'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { databaseActionError } from '@/lib/supabase/action-error';
import { createClient } from '@/lib/supabase/server';
import { propertyStatusSchema } from '@/lib/validations/property';
import { tenantStatusSchema } from '@/lib/validations/tenant';

const selection = z.object({
  kind: z.enum(['properties', 'tenants']),
  ids: z.array(z.uuid()).min(1).max(500),
  operation: z.discriminatedUnion('type', [
    z.object({ type: z.literal('delete') }),
    z.object({ type: z.literal('status'), value: z.string() }),
  ]),
});

export async function updateSelectedRecords(input: z.input<typeof selection>): Promise<{ count?: number; error?: string }> {
  const parsed = selection.safeParse(input);
  if (!parsed.success) return { error: 'Select between 1 and 500 records.' };
  const { kind, operation } = parsed.data;
  const ids = [...new Set(parsed.data.ids)];
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sign in to update records.' };

  let result;
  if (operation.type === 'delete') {
    result = await supabase.from(kind).delete().eq('created_by', user.id).in('id', ids).select('id');
  } else if (kind === 'properties') {
    const status = propertyStatusSchema.safeParse(operation.value);
    if (!status.success) return { error: 'Choose a valid property status.' };
    result = await supabase.from(kind).update({ status: status.data }).eq('created_by', user.id).in('id', ids).select('id');
  } else {
    const status = tenantStatusSchema.safeParse(operation.value);
    if (!status.success) return { error: 'Choose a valid pipeline stage.' };
    result = await supabase.from(kind).update({ status: status.data }).eq('created_by', user.id).in('id', ids).select('id');
  }

  if (result.error) return databaseActionError(kind + '.bulk.' + operation.type, result.error);
  revalidatePath('/' + kind);
  revalidatePath('/' + kind + '/[id]', 'page');
  revalidatePath('/dashboard');
  revalidatePath('/matching');
  if (kind === 'properties') {
    revalidatePath('/owners');
    revalidatePath('/owners/[id]', 'page');
  }
  return { count: result.data?.length ?? 0 };
}
