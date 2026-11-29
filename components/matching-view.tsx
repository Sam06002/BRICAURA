'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveFollowUp } from '@/app/actions/follow-up';
import { getMatchesForTenant, type MatchResult } from '@/lib/matching';
import { normalizePhone } from '@/lib/phone';
import type { Property, Tenant } from '@/types';
import { formatCurrency } from '@/utils';
import { useWorkspaceAccount } from './dashboard-shell';
import { PageControlBar } from './page-control-bar';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

function reasonLine(result: MatchResult) {
  const { budget, location, furnishing } = result.scoreBreakdown;
  return [
    budget >= 30 ? 'Budget fit' : budget > 0 ? 'Slightly over budget' : 'Over budget',
    location === 20 ? 'Flexible location' : location > 0 ? 'Area match' : 'Area mismatch',
    furnishing === 10 ? 'Furnishing fit' : furnishing === 8 ? 'Higher furnishing' : 'Furnishing mismatch',
  ].join(', ');
}

function whatsappLink(tenant: Tenant, property: Property) {
  const phone = normalizePhone(tenant.contact);
  const recipient = /^\+\d{7,15}$/.test(phone) ? phone.slice(1) : '';
  const draft = `Hi ${tenant.name}, I found a ${property.type} rental at ${property.location} for ${formatCurrency(property.rent)}/month. Would you like to schedule a visit?`;
  return 'https://wa.me/' + recipient + '?text=' + encodeURIComponent(draft);
}

export function MatchingView({ properties, tenants }: { properties: Property[]; tenants: Tenant[] }) {
  const router = useRouter();
  const account = useWorkspaceAccount();
  const storageKey = 'bricaura.dismissedMatches.' + account;
  const [selected, setSelected] = useState<string>();
  const [search, setSearch] = useState('');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [visit, setVisit] = useState<{ tenant: Tenant; property: Property }>();
  const [notice, setNotice] = useState('');
  const [visitError, setVisitError] = useState('');
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setDismissed(Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      setDismissed([]);
    }
  }, [storageKey]);

  const availableTenants = tenants.filter(tenant => tenant.status !== 'Closed' && tenant.status !== 'Lost');
  const visibleTenants = availableTenants.filter(tenant => tenant.name.toLowerCase().includes(search.trim().toLowerCase()));
  const tenant = visibleTenants.find(tenant => tenant.id === selected) ?? visibleTenants[0];
  const ranked = useMemo(() => tenant ? getMatchesForTenant(tenant, properties) : [], [tenant, properties]);
  const prefix = tenant ? tenant.id + ':' : '';
  const visibleMatches = ranked.filter(({ property }) => !dismissed.includes(prefix + property.id));

  function storeDismissals(next: string[]) {
    setDismissed(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep the preference for the current session. */ }
  }

  return (
    <div className="space-y-4">
      <PageControlBar title="Matches" />
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <section className="min-w-0 rounded-md border bg-card" aria-labelledby="match-tenants-heading">
          <div className="space-y-2 border-b p-3">
            <h2 id="match-tenants-heading" className="font-semibold">Tenants</h2>
            <Input aria-label="Find tenants" placeholder="Find tenants…" value={search} onChange={event => setSearch(event.target.value)} />
          </div>
          <ul className="max-h-[60vh] divide-y overflow-auto">
            {visibleTenants.map(item => (
              <li key={item.id}>
                <button type="button" aria-pressed={item.id === tenant?.id}
                  className="block w-full truncate px-3 py-2 text-left hover:bg-muted aria-pressed:bg-secondary aria-pressed:text-primary"
                  onClick={() => { setSelected(item.id); setNotice(''); }}>
                  {item.name}
                </button>
              </li>
            ))}
          </ul>
          {!visibleTenants.length && <p className="p-3 text-muted-foreground">No active tenants found.</p>}
        </section>

        <section className="min-w-0 rounded-md border bg-card" aria-labelledby="ranked-properties-heading">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
            <h2 id="ranked-properties-heading" className="font-semibold">{tenant ? 'Properties for ' + tenant.name : 'Ranked properties'}</h2>
            {tenant && ranked.some(({ property }) => dismissed.includes(prefix + property.id)) && (
              <Button size="sm" variant="ghost" onClick={() => storeDismissals(dismissed.filter(id => !id.startsWith(prefix)))}>
                Restore dismissed
              </Button>
            )}
          </header>
          {notice && <p role="status" className="px-3 pt-2 text-muted-foreground">{notice}</p>}
          {visibleMatches.length ? (
            <ul className="divide-y">
              {visibleMatches.map(({ property, result }) => (
                <li key={property.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <Link className="font-medium hover:underline" href={'/properties/' + property.id}>{property.type} in {property.location}</Link>
                      <span className="text-xs font-semibold tabular-nums">{result.score}%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{reasonLine(result)}</p>
                  </div>
                  {tenant && <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => { setVisitError(''); setVisit({ tenant, property }); }}>Create visit</Button>
                    <a href={whatsappLink(tenant, property)} target="_blank" rel="noopener noreferrer" className="text-xs hover:underline">Share on WhatsApp</a>
                    <Button size="sm" variant="ghost" onClick={() => storeDismissals([...dismissed, prefix + property.id])}>Dismiss</Button>
                  </div>}
                </li>
              ))}
            </ul>
          ) : <p className="p-3 text-muted-foreground">{tenant ? 'No matching properties to show.' : 'Select a tenant to see their matches.'}</p>}
        </section>
      </div>
      <Dialog open={!!visit} onOpenChange={open => { if (!open && !pending) setVisit(undefined); }}>
        {visit && (
          <DialogContent>
            <DialogTitle>Create visit</DialogTitle>
            <DialogDescription>{visit.tenant.name} · {visit.property.type} in {visit.property.location}. The date is saved on the tenant’s record.</DialogDescription>
            <form className="space-y-3" onSubmit={event => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              form.set('id', visit.tenant.id);
              form.set('kind', 'tenants');
              form.set('intent', 'visit');
              startTransition(async () => {
                try {
                  const result = await saveFollowUp(form);
                  if (result.error) { setVisitError(result.error); return; }
                  setNotice('Visit date saved for ' + visit.tenant.name + '.');
                  setVisit(undefined);
                  router.refresh();
                } catch {
                  setVisitError('The visit could not be saved. Try again.');
                }
              });
            }}>
              <div className="space-y-1">
                <Label htmlFor="match-visit-date">Visit date</Label>
                <Input id="match-visit-date" type="date" name="visit" required defaultValue={visit.tenant.visit_on ?? ''} />
              </div>
              {visitError && <p role="alert" className="text-muted-foreground">{visitError}</p>}
              <Button type="submit" disabled={pending}>Save visit</Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
