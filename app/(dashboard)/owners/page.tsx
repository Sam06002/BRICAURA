import { getOwnersWithStats } from '@/app/actions/owners';
import { AddOwnerDialog } from '@/components/add-owner-dialog';
import { OwnerList } from '@/components/owner-list';

export default async function OwnersPage() {
  const owners = await getOwnersWithStats();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Property Owners
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Reusable landlord directory connected to your rental inventory.
          </p>
        </div>
        <AddOwnerDialog />
      </div>

      <OwnerList initialOwners={owners} />
    </div>
  );
}

