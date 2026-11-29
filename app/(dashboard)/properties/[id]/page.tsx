import Link from 'next/link';
import { getPropertyById } from '@/app/actions/properties';
import { getTenants } from '@/app/actions/tenants';
import { getMatchesForProperty } from '@/lib/matching';
import { PropertyDetailView } from '@/components/property-detail-view';

interface PropertyDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PropertyDetailPage({ params }: PropertyDetailPageProps) {
  const { id } = await params;

  const [property, tenants] = await Promise.all([
    getPropertyById(id),
    getTenants(),
  ]);

  // Not found or not owned by user (Supabase RLS filters out unowned records)
  if (!property) {
    return (
      <p className="text-muted-foreground">
        Property not found. <Link href="/properties" className="underline">View properties</Link>
      </p>
    );
  }

  // Calculate up to 5 open tenant matches with score >= 50
  const matchingTenants = getMatchesForProperty(property, tenants, 50).slice(0, 5);

  return (
    <PropertyDetailView
      initialProperty={property}
      matchingTenants={matchingTenants}
    />
  );
}
