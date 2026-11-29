import { getProperties } from '@/app/actions/properties';
import { getTenants } from '@/app/actions/tenants';
import { MatchingView } from '@/components/matching-view';

export default async function MatchingPage() {
  const [properties, tenants] = await Promise.all([
    getProperties(),
    getTenants(),
  ]);

  return <MatchingView properties={properties} tenants={tenants} />;
}
