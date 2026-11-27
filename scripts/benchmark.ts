import { performance } from 'node:perf_hooks';
import { buildMatchIndex } from '../lib/matching';
import { readAllPages } from '../lib/supabase/read-all-pages';
import type { Property, Tenant } from '../types';

const propertyTypes = ['1BHK', '2BHK', '3BHK', '4BHK', 'Office'] as const;
const properties = Array.from({ length: 2_000 }, (_, i) => ({
  id: String(i), location: `Sector ${i % 32}`, type: propertyTypes[i % 5],
  rent: 10_000 + (i % 40) * 1000, status: i % 10 === 0 ? 'Rented' : 'Available',
  furnishing: 'Unfurnished', is_immediate: true,
}) as Property);
const tenants = Array.from({ length: 1_000 }, (_, i) => ({
  id: String(i), status: 'New', budget_min: 10_000, budget_max: 20_000 + (i % 15) * 1000,
  preferred_type: [propertyTypes[i % 5]], preferred_locations: [`Sector ${i % 32}`],
  furnishing_preference: 'Any', move_in_date: '2026-12-01',
}) as Tenant);

async function benchmark() {
  const start = performance.now();
  let pageRequests = 0;
  const rows = await readAllPages('synthetic properties', async (from, to) => {
    pageRequests++;
    return { data: properties.slice(from, to + 1), error: null };
  });
  console.log(JSON.stringify({ stage: 'retrieval adapter, no network', rows: rows.length, pageRequests, milliseconds: Math.round(performance.now() - start) }));

  for (const strict of [false, true]) {
    const start = performance.now();
    const result = buildMatchIndex(tenants, properties, { propertyType: strict, maximumRent: strict });
    const matches = [...result.byTenant.values()].reduce((total, group) => total + group.length, 0);
    console.log(JSON.stringify({ stage: strict ? 'required type and budget' : 'flexible', tenants: tenants.length, properties: properties.length, matches, milliseconds: Math.round(performance.now() - start) }));
  }
}

void benchmark();
