import Link from 'next/link';
import { getTenantById } from '@/app/actions/tenants';
import { getProperties } from '@/app/actions/properties';
import { getMatchesForTenant } from '@/lib/matching';
import { TenantDetailView } from '@/components/tenant-detail-view';

interface TenantDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function TenantDetailPage({ params }: TenantDetailPageProps) {
  const { id } = await params;

  const [tenant, properties] = await Promise.all([
    getTenantById(id),
    getProperties(),
  ]);

  // Not found or not owned by user (Supabase RLS filters out unowned records)
  if (!tenant) {
    return (
      <p className="text-muted-foreground">
        Tenant not found. <Link href="/tenants" className="underline">View tenants</Link>
      </p>
    );
  }

  // Calculate up to 5 available property matches with score >= 50
  const matchingProperties = getMatchesForTenant(tenant, properties, 50).slice(0, 5);

  return (
    <TenantDetailView
      initialTenant={tenant}
      matchingProperties={matchingProperties}
    />
  );
}
