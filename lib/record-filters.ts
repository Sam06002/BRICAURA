import type { Property, Tenant } from '@/types';

export type WorkspaceRecord = Property | Tenant;
export type RecordFilters = { search: string; status: string; type: string; minimum: string; maximum: string; location: string };

export const emptyRecordFilters: RecordFilters = {
  search: '', status: '', type: '', minimum: '', maximum: '', location: '',
};

export function isProperty(record: WorkspaceRecord): record is Property {
  return 'location' in record;
}

export function recordName(record: WorkspaceRecord) {
  return isProperty(record) ? record.location : record.name;
}

export function recordMatchesFilters(record: WorkspaceRecord, filters: RecordFilters): boolean {
  if (filters.minimum && filters.maximum && Number(filters.minimum) > Number(filters.maximum)) return false;
  const property = isProperty(record);
  const types = property ? [record.type] : record.preferred_type;
  const locations = property ? [record.location] : record.preferred_locations;
  const minimum = property ? record.rent : record.budget_min;
  const maximum = property ? record.rent : record.budget_max;
  const terms = [
    ...locations, ...types, record.notes,
    ...(property ? [record.owner_name, record.owner_contact] : [record.name, record.contact, record.special_requirements]),
  ];

  return (!filters.status || record.status === filters.status)
    && (!filters.type || types.some(type => type === filters.type))
    && (!filters.minimum || maximum >= Number(filters.minimum))
    && (!filters.maximum || minimum <= Number(filters.maximum))
    && (!filters.location.trim() || locations.some(location => location.toLowerCase().includes(filters.location.trim().toLowerCase())))
    && (!filters.search.trim() || terms.some(term => term?.toLowerCase().includes(filters.search.trim().toLowerCase())));
}
