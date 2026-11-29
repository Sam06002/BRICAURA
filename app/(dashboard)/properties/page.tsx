import { getProperties } from '@/app/actions/properties';
import { getOwners } from '@/app/actions/owners';
import { PropertyList } from '@/components/property-list';

export default async function PropertiesPage() {
  const [properties, owners] = await Promise.all([
    getProperties(),
    getOwners(),
  ]);

  return <PropertyList initialProperties={properties} owners={owners} />;
}
