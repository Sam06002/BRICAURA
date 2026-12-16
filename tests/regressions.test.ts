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

test('dashboard prioritizes visits, due dates, negotiations, and stale records', async () => {
  const { getFollowUpRows } = await import('../lib/dashboard-follow-up');
  const now = new Date('2026-11-27T20:00:00Z');
  const tenant = { id: 'fresh', name: 'Fresh', status: 'New', created_at: '2026-11-26T20:00:00Z' } as Tenant;
  const records = [
    tenant,
    { ...tenant, id: 'visit', visit_on: '2026-11-28' },
    { ...tenant, id: 'future-visit', visit_on: '2026-11-29' },
    { ...tenant, id: 'due', next_follow_up: '2026-11-28' },
    { ...tenant, id: 'negotiating', status: 'Negotiating' },
    { ...tenant, id: 'boundary', created_at: '2026-11-24T20:00:00Z' },
    { ...tenant, id: 'stale', created_at: '2026-11-24T19:59:59Z' },
    { ...tenant, id: 'contacted', created_at: '2026-11-17T20:00:00Z', last_contact_at: '2026-11-26T20:00:00Z' },
    { ...tenant, id: 'closed', status: 'Closed', visit_on: '2026-11-28' },
  ] satisfies Tenant[];
  const properties = [
    { id: 'available', type: '2BHK', location: 'Baner', status: 'Available', created_at: '2026-11-21T20:00:00Z' },
    { id: 'rented', status: 'Rented', visit_on: '2026-11-28' },
  ] as Property[];

  const rows = getFollowUpRows(records, properties, now);
  assert.deepEqual(rows.map(row => row.href), [
    '/tenants/visit', '/tenants/due', '/tenants/negotiating', '/properties/available', '/tenants/stale',
  ]);
  assert.equal(rows[0].action, 'Confirm today’s visit');
  assert.equal(rows[4].lastContact, undefined);
});

test('record views filter available properties and overlapping tenant budgets', async () => {
  const { emptyRecordFilters, recordMatchesFilters } = await import('../lib/record-filters');
  const property = { location: 'Baner', rent: 25000, status: 'Available', type: '2BHK', owner_name: 'Broker', owner_contact: '555' } as Property;
  const preset = { ...emptyRecordFilters, status: 'Available', type: '2BHK', maximum: '24999.99', location: 'baner' };
  assert.equal(recordMatchesFilters(property, preset), false);
  assert.equal(recordMatchesFilters({ ...property, rent: 24000 }, preset), true);
  const tenant = { name: 'Riya', budget_min: 20000, budget_max: 30000, status: 'New', preferred_type: ['2BHK'], preferred_locations: ['Baner'] } as Tenant;
  assert.equal(recordMatchesFilters(tenant, { ...emptyRecordFilters, minimum: '29000', maximum: '31000', location: 'Baner' }), true);
  assert.equal(recordMatchesFilters(tenant, { ...emptyRecordFilters, minimum: '31000' }), false);
  assert.equal(recordMatchesFilters(tenant, { ...emptyRecordFilters, minimum: '29000', maximum: '25000' }), false);
});

test('public entry pages can render even without Supabase environment variables', async () => {
  const { NextRequest } = await import('next/server');
  const { middleware } = await import('../middleware');
  const env = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'] as const;
  const original = env.map(key => process.env[key]);
  try {
    for (const key of env) delete process.env[key];
    for (const path of ['/', '/?from=home', '/login', '/login/', '/login?error=test']) {
      const response = await middleware(new NextRequest('https://bricaura.example' + path));
      assert.equal(response.headers.get('x-middleware-next'), '1', path);
    }
    // Private requests must still go through the existing authentication path.
    for (const path of ['/dashboard', '/properties', '/auth/callback', '/reset-password']) {
      await assert.rejects(() => middleware(new NextRequest('https://bricaura.example' + path)));
    }
  } finally {
    for (const [index, key] of env.entries()) {
      if (original[index] === undefined) delete process.env[key];
      else process.env[key] = original[index];
    }
  }
});
