import Link from 'next/link';
import { PageControlBar } from '@/components/page-control-bar';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { createClient } from '@/lib/supabase/server';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="space-y-4">
      <PageControlBar title="Account settings"
        action={<Link className={buttonVariants({ size: 'sm' })} href="/forgot-password">Reset password</Link>} />
      <Card>
        <CardContent>
          <dl className="space-y-1">
            <dt className="text-muted-foreground">Signed-in email</dt>
            <dd className="break-all font-medium">{user?.email}</dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
