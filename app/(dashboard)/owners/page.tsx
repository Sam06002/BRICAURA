import { getOwnersWithStats } from '@/app/actions/owners';
import { OwnerList } from '@/components/owner-list';

export default async function OwnersPage() {
  const owners = await getOwnersWithStats();

  return <OwnerList initialOwners={owners} />;
}
