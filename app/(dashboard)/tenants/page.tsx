import { getTenants } from '@/app/actions/tenants';
import { TenantList } from '@/components/tenant-list';

export default async function TenantsPage() {
  const tenants = await getTenants();

  return <TenantList initialTenants={tenants} />;
}
