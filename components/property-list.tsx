import type { Owner, Property } from '@/types';
import { AddPropertyDialog } from './add-property-dialog';
import { RecordWorkspace } from './record-workspace';

export function PropertyList({ initialProperties, owners }: { initialProperties: Property[]; owners: Owner[] }) {
  return <RecordWorkspace kind="properties" records={initialProperties} owners={owners} createAction={<AddPropertyDialog key="create-property" owners={owners} />} />;
}
