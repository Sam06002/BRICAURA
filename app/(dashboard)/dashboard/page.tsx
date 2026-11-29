import Link from 'next/link';
import { getProperties } from '@/app/actions/properties';
import { getTenants } from '@/app/actions/tenants';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getFollowUpRows } from '@/lib/dashboard-follow-up';
import { calculateMatchScore } from '@/lib/matching';
import { normalizePhone } from '@/lib/phone';
import type { Property, Tenant } from '@/types';
import { formatCurrency } from '@/utils';

const contactDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });

function shareMatch(tenant: Tenant, property: Property) {
  const number = normalizePhone(tenant.contact);
  const recipient = number.startsWith('+') && /^\+\d{7,15}$/.test(number) ? number.slice(1) : '';
  const message = `Hi ${tenant.name}, I found a ${property.type} rental at ${property.location} for ${formatCurrency(property.rent)}/month. Would you like to schedule a visit?`;
  return 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(message);
}

export default async function DashboardPage() {
  const [properties, tenants] = await Promise.all([getProperties(), getTenants()]);
  const available = properties.filter(property => property.status === 'Available');
  const open = tenants.filter(tenant => tenant.status !== 'Closed' && tenant.status !== 'Lost');
  const stats = [
    ['Available', available.length],
    ['In discussion', properties.filter(property => property.status === 'Under Discussion').length],
    ['Rented', properties.filter(property => property.status === 'Rented').length],
    ['Open leads', open.length],
    ['Negotiating', open.filter(tenant => tenant.status === 'Negotiating').length],
  ] as const;

  const followUps = getFollowUpRows(tenants, properties, new Date());
  const matches: { tenant: Tenant; property: Property; score: number }[] = [];
  for (const tenant of open) {
    for (const property of available) {
      if (property.rent > tenant.budget_max * 1.1) continue;
      const { score } = calculateMatchScore(tenant, property);
      if (score < 70 || (matches.length === 5 && score <= matches[4].score)) continue;
      matches.push({ tenant, property, score });
      matches.sort((a, b) => b.score - a.score);
      if (matches.length > 5) matches.pop();
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Dashboard</h1>
      <dl aria-label="Pipeline totals" className="grid grid-cols-5 divide-x border-b bg-card py-2">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0 px-1.5 sm:px-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-base font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="min-w-0" aria-labelledby="follow-up-heading">
          <h2 id="follow-up-heading" className="mb-2 text-sm font-semibold">Follow up today</h2>
          {followUps.length ? (
            <div className="rounded-md border bg-card">
              <Table aria-labelledby="follow-up-heading">
                <TableHeader><TableRow>
                  <TableHead scope="col">Name</TableHead>
                  <TableHead scope="col">Stage</TableHead>
                  <TableHead scope="col">Last contact</TableHead>
                  <TableHead scope="col">Next action</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {followUps.map(row => (
                    <TableRow key={row.href}>
                      <TableCell><Link className="hover:underline" href={row.href}>{row.name}</Link></TableCell>
                      <TableCell>{row.stage}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {row.lastContact ? <time dateTime={row.lastContact}>{contactDate.format(new Date(row.lastContact))}</time> : 'Not recorded'}
                      </TableCell>
                      <TableCell><Link className="hover:underline" href={row.href + '#follow-up'}>{row.action}</Link></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : <p className="text-muted-foreground">No follow-ups due. <Link className="underline" href="/tenants">View tenants</Link></p>}
        </section>

        <section className="min-w-0" aria-labelledby="matches-heading">
          <h2 id="matches-heading" className="mb-2 text-sm font-semibold">Top matches</h2>
          {matches.length ? (
            <div className="rounded-md border bg-card">
              <Table aria-labelledby="matches-heading">
                <TableHeader><TableRow>
                  <TableHead scope="col">Tenant</TableHead>
                  <TableHead scope="col">Property</TableHead>
                  <TableHead scope="col">Score</TableHead>
                  <TableHead scope="col">Share</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {matches.map(({ tenant, property, score }) => (
                    <TableRow key={tenant.id + ':' + property.id}>
                      <TableCell><Link className="hover:underline" href={'/tenants/' + tenant.id}>{tenant.name}</Link></TableCell>
                      <TableCell><Link className="hover:underline" href={'/properties/' + property.id}>{property.type} in {property.location}</Link></TableCell>
                      <TableCell className="tabular-nums">{score}%</TableCell>
                      <TableCell><a className="hover:underline" href={shareMatch(tenant, property)} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : <p className="text-muted-foreground">No strong matches yet. <Link className="underline" href="/matching">View matches</Link></p>}
        </section>
      </div>
    </div>
  );
}
