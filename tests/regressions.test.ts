import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authRedirectTarget } from '../lib/auth-redirect';
import { calculateMatchScore } from '../lib/matching';
import type { Property, Tenant } from '../types';

test('classifies budget fit and stretch boundaries', () => {
  const tenant = {
    budget_min: 20_000, budget_max: 25_000, preferred_locations: ['Sargasan'],
    preferred_type: ['2BHK'], furnishing_preference: 'Any',
  } as Tenant;
  const property = {
    location: 'Sargasan', type: '2BHK', furnishing: 'Unfurnished', is_immediate: true,
  } as Property;
  for (const [rent, expectedPoints] of [[15_000, 30], [20_000, 35], [25_000, 35], [26_250, 25], [27_500, 15], [27_501, 0]]) {
    const match = calculateMatchScore(tenant, { ...property, rent });
    assert.equal(match.scoreBreakdown.budget, expectedPoints, `rent ${rent}`);
  }
  assert.match(calculateMatchScore(tenant, { ...property, rent: 15_000 }).reasons[0].text, /below minimum/);
});

test('authentication returns only to the same origin', () => {
  const origin = 'https://bricaura.example';
  assert.equal(authRedirectTarget('/properties?status=Available', origin).href, origin + '/properties?status=Available');
  for (const target of [null, 'https://example.test', '//example.test', '/\\example.test', '@example.test']) {
    assert.equal(authRedirectTarget(target, origin).href, origin + '/dashboard');
  }
});

test('location matching respects complete locality tokens', () => {
  const tenant = {
    preferred_locations: ['Sector 2'], preferred_type: ['2BHK'],
    budget_min: 1, budget_max: 30_000, furnishing_preference: 'Any',
  } as Tenant;
  const property = { type: '2BHK', rent: 20_000, furnishing: 'Unfurnished', is_immediate: true } as Property;
  assert.equal(calculateMatchScore(tenant, { ...property, location: 'Sector 21, Gandhinagar' }).scoreBreakdown.location, 0);
  assert.equal(calculateMatchScore(tenant, { ...property, location: 'Sector 2, Gandhinagar' }).scoreBreakdown.location, 24);
});

test('list pagination keeps reading when the server applies a smaller row limit', async () => {
  const { readAllPages } = await import('../lib/supabase/read-all-pages');
  const rows = [1, 2, 3, 4, 5];
  assert.deepEqual(await readAllPages('fixture', async from => ({
    data: rows.slice(from, from + 2), error: null,
  })), rows);
});

test('bidirectional index shares scoring and excludes incompatible strict candidates', async () => {
  const { buildMatchIndex } = await import('../lib/matching');
  const tenant = {
    id: 'tenant', status: 'New', budget_min: 10_000, budget_max: 20_000,
    preferred_locations: ['Sector 2'], preferred_type: ['2BHK'], furnishing_preference: 'Any',
    move_in_date: '2026-12-10',
  } as Tenant;
  const property = {
    id: 'property', location: 'Sector 2', type: '2BHK', rent: 20_500, furnishing: 'Unfurnished',
    status: 'Available', is_immediate: false, available_from: '2026-12-15',
  } as Property;
  const index = buildMatchIndex([tenant], [property]);
  assert.ok(index.byTenant.has(tenant.id));
  assert.equal(index.byTenant.get(tenant.id)?.[0].result, index.byProperty.get(property.id)?.[0].result);
  for (const required of [{ maximumRent: true }, { moveInDate: true }]) {
    assert.equal(buildMatchIndex([tenant], [property], required).byTenant.size, 0);
  }
  assert.equal(buildMatchIndex([tenant], [{ ...property, type: '1BHK' }], { propertyType: true }).byTenant.size, 0);
});

test('normalizes Indian and international phones while retaining legacy text', async () => {
  const { normalizePhone } = await import('../lib/phone');
  assert.equal(normalizePhone('098765 43210'), '+919876543210');
  assert.equal(normalizePhone('+44 20 7946 0958'), '+442079460958');
  assert.equal(normalizePhone('legacy note'), 'legacy note');
});

test('rejects inverted budget ranges and future immediate availability', async () => {
  const { tenantUpdateSchema } = await import('../lib/validations/tenant');
  const { propertyUpdateSchema } = await import('../lib/validations/property');
  assert.equal(tenantUpdateSchema.safeParse({ budget_min: 20_000, budget_max: 15_000 }).success, false);
  assert.equal(tenantUpdateSchema.safeParse({ status: 'New' }).success, true);
  assert.equal(propertyUpdateSchema.safeParse({ is_immediate: true, available_from: '2099-01-01' }).success, false);
  assert.equal(propertyUpdateSchema.safeParse({ is_immediate: false, available_from: '2099-01-01' }).success, true);
});
