import type { Property, Tenant } from '@/types';

const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });

export function getFollowUpRows(tenants: Tenant[], properties: Property[], now: Date) {
  const today = day.format(now);
  const staleBefore = now.getTime() - 3 * 24 * 60 * 60 * 1000;

  const records = [
    ...tenants.filter(record => record.status !== 'Closed' && record.status !== 'Lost').map(record => ({
      ...record,
      name: record.name,
      href: '/tenants/' + record.id,
      due: record.next_follow_up,
      negotiating: record.status === 'Negotiating',
      staleAction: 'Contact tenant',
    })),
    ...properties.filter(record => record.status !== 'Rented').map(record => ({
      ...record,
      name: record.type + ' in ' + record.location,
      href: '/properties/' + record.id,
      due: null,
      negotiating: record.status === 'Under Discussion',
      staleAction: 'Contact owner',
    })),
  ];

  return records.flatMap(record => {
    const lastActivity = Date.parse(record.last_contact_at ?? record.created_at);
    let next: { action: string; priority: number } | undefined;
    if (record.visit_on && record.visit_on <= today) {
      next = { action: record.visit_on === today ? 'Confirm today’s visit' : 'Review visit outcome', priority: 0 };
    } else if (record.due && record.due <= today) {
      next = { action: record.due < today ? 'Overdue follow-up' : 'Follow up today', priority: 1 };
    } else if (record.negotiating) {
      next = { action: 'Check negotiation', priority: 2 };
    } else if (lastActivity < staleBefore) {
      next = { action: record.staleAction, priority: 3 };
    }

    return next ? [{
      name: record.name, href: record.href, stage: record.status, lastContact: record.last_contact_at,
      lastActivity, ...next,
    }] : [];
  }).sort((a, b) => a.priority - b.priority || a.lastActivity - b.lastActivity);
}
