import type { Tenant } from '@/types';
import { AddTenantDialog } from './add-tenant-dialog';
import { RecordWorkspace } from './record-workspace';

export function TenantList({ initialTenants }: { initialTenants: Tenant[] }) {
  return <RecordWorkspace kind="tenants" records={initialTenants} createAction={<AddTenantDialog key="create-tenant" />} />;
}
