'use client';

import { RecordFollowUp } from './record-follow-up';
import { RecordBreadcrumb } from './dashboard-shell';
import { PageControlBar } from './page-control-bar';

import { phoneLinkDigits } from '@/lib/phone';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Tenant, Property, TenantStatus } from '@/types';
import type { MatchResult } from '@/lib/matching';
import { updateTenant, deleteTenant } from '@/app/actions/tenants';
import { EditTenantDialog } from '@/components/edit-tenant-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency, formatDate } from '@/utils';
import {
  Phone,
  MessageCircle,
  Pencil,
  Trash2,
  IndianRupee,
  Armchair,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';

interface TenantDetailViewProps {
  initialTenant: Tenant;
  matchingProperties: Array<{
    property: Property;
    result: MatchResult;
  }>;
}

export function TenantDetailView({
  initialTenant,
  matchingProperties,
}: TenantDetailViewProps) {
  const router = useRouter();
  const [tenant, setTenant] = useState<Tenant>(initialTenant);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [, startTransition] = useTransition();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [followUpDate, setFollowUpDate] = useState<string>(initialTenant.next_follow_up || '');
  const [isUpdatingFollowUp, setIsUpdatingFollowUp] = useState(false);

  const cleanPhone = phoneLinkDigits(tenant.contact);

  const todayStr = new Date().toISOString().split('T')[0];
  const followUp = tenant.next_follow_up;
  const isOverdue = !!followUp && followUp < todayStr;
  const isDueToday = !!followUp && followUp === todayStr;

  const handleSaveFollowUp = (dateValue: string | null) => {
    setIsUpdatingFollowUp(true);
    startTransition(async () => {
      const res = await updateTenant(tenant.id, { next_follow_up: dateValue });
      setIsUpdatingFollowUp(false);
      if (res.success) {
        setTenant((prev) => ({ ...prev, next_follow_up: dateValue }));
        setFollowUpDate(dateValue || '');
        router.refresh();
      } else {
        alert(res.error || 'Failed to update follow-up date');
      }
    });
  };

  // Status Colors
  const getStatusColor = (status: TenantStatus) => {
    switch (status) {
      case 'New':
        return 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border';
      case 'Site Visit Done':
        return 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border';
      case 'Negotiating':
        return 'bg-status-warning text-status-warning-foreground border-status-warning-border';
      case 'Closed':
        return 'bg-status-success text-status-success-foreground border-status-success-border';
      case 'Lost':
        return 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border';
      default:
        return 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border';
    }
  };

  // Status Change
  const handleStatusChange = (newStatus: TenantStatus) => {
    setIsUpdatingStatus(true);
    startTransition(async () => {
      const res = await updateTenant(tenant.id, { status: newStatus });
      setIsUpdatingStatus(false);
      if (res.success) {
        setTenant((prev) => ({ ...prev, status: newStatus }));
        router.refresh();
      }
    });
  };

  // Delete
  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this tenant inquiry? This action cannot be undone.')) {
      return;
    }
    setIsDeleting(true);
    const res = await deleteTenant(tenant.id);
    if (res.success) {
      router.push('/tenants');
    } else {
      setIsDeleting(false);
      alert(res.error || 'Failed to delete tenant');
    }
  };

  // WhatsApp link with prefilled line using tenant name
  const tenantWaUrl = `https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(tenant.name)},%20I%20have%20an%20update%20regarding%20your%20property%20requirements%20on%20BRICAURA.`;

  return (
    <div className="space-y-4">
      <RecordBreadcrumb title={tenant.name} />
      <PageControlBar title={tenant.name} action={
        <Button
          size="sm"
          onClick={() => setIsEditing(true)}
          className="gap-1.5 text-xs"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit
        </Button>
      } tools={<>
      <Select
        value={tenant.status}
        onValueChange={(val) => {
          if (val) handleStatusChange(val as TenantStatus);
        }}
        disabled={isUpdatingStatus}
      >
        <SelectTrigger aria-label="Record status" className={`h-7 text-xs px-2.5 w-[150px] font-medium border ${getStatusColor(tenant.status)}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="New">New</SelectItem>
          <SelectItem value="Site Visit Done">Site Visit Done</SelectItem>
          <SelectItem value="Negotiating">Negotiating</SelectItem>
          <SelectItem value="Closed">Closed</SelectItem>
          <SelectItem value="Lost">Lost</SelectItem>
        </SelectContent>
      </Select>
        <a
          href={`tel:${tenant.contact}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-foreground text-xs font-semibold transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-muted-foreground" />
          Call
        </a>

        <a
          href={tenantWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-muted-foreground text-xs font-semibold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5 text-muted-foreground" />
          WhatsApp
        </a>


        <Button
          variant="outline"
          size="sm"
          onClick={handleDelete}
          disabled={isDeleting}
          className="gap-1.5 text-xs text-muted-foreground hover:text-muted-foreground hover:bg-muted border-border"
        >
          {isDeleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          Delete
        </Button>
      </>} />
      <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {isOverdue && (
          <Badge variant="outline" className="text-xs font-semibold bg-status-danger text-status-danger-foreground border-status-danger-border">
            Follow-up Overdue ({formatDate(followUp!)})
          </Badge>
        )}
        {isDueToday && (
          <Badge variant="outline" className="text-xs font-semibold bg-status-warning text-status-warning-foreground border-status-warning-border">
            Follow-up Due Today
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          Created on {formatDate(tenant.created_at)}
        </span>
      </div>
      <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
        <span>Budget:</span>
        <span className="font-semibold text-foreground">
          {formatCurrency(Number(tenant.budget_min))} - {formatCurrency(Number(tenant.budget_max))}
        </span>
        <span>/month</span>
      </p>
      </div>

      <RecordFollowUp kind="tenants" id={tenant.id} lastContact={initialTenant.last_contact_at} visit={initialTenant.visit_on} />

      {/* Main Details Grid: Mobile in 1 column, lg in 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Requirements & Locations (2 cols on lg) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Requirements & Budget */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Requirement Details</CardTitle>
              <CardDescription className="text-xs">
                Budget scope, preferred configurations, and timeline
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-muted-foreground" />
                  Budget Min
                </span>
                <p className="text-xl sm:text-2xl font-bold text-foreground">
                  {formatCurrency(Number(tenant.budget_min))}
                </p>
                <span className="text-[11px] text-muted-foreground">minimum</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-muted-foreground" />
                  Budget Max
                </span>
                <p className="text-xl sm:text-2xl font-bold text-foreground">
                  {formatCurrency(Number(tenant.budget_max))}
                </p>
                <span className="text-[11px] text-muted-foreground">maximum</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Armchair className="w-3 h-3 text-muted-foreground" />
                  Furnishing
                </span>
                <p className="text-base sm:text-lg font-bold text-foreground">
                  {tenant.furnishing_preference}
                </p>
                <span className="text-[11px] text-muted-foreground">preference</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  Move-in Date
                </span>
                <p className="text-base sm:text-lg font-bold text-foreground">
                  {tenant.move_in_date ? formatDate(tenant.move_in_date) : 'Flexible'}
                </p>
                <span className="text-[11px] text-muted-foreground">target date</span>
              </div>
            </CardContent>
          </Card>

          {/* Preferences: Types & Localities */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Preferences & Search Scope</CardTitle>
              <CardDescription className="text-xs">
                Requested property types and target localities
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Preferred Property Types
                </span>
                <div className="flex flex-wrap gap-2">
                  {tenant.preferred_type.map((type) => (
                    <span
                      key={type}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-muted text-muted-foreground text-xs font-semibold border border-border"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Preferred Localities
                </span>
                <div className="flex flex-wrap gap-2">
                  {tenant.preferred_locations.map((loc) => (
                    <span
                      key={loc}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-muted text-foreground text-xs font-medium"
                    >
                      {loc}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Special Requirements & Notes */}
          {(tenant.special_requirements || tenant.notes) && (
            <Card className="border-border">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-base font-bold">Special Requirements & Notes</CardTitle>
                <CardDescription className="text-xs">
                  Specific criteria, pet policies, or internal observations
                </CardDescription>
              </CardHeader>
              <CardContent className="p-card space-y-4">
                {tenant.special_requirements && (
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Special Requirements
                    </span>
                    <p className="text-xs sm:text-sm text-foreground bg-muted border border-border p-3 rounded-md leading-relaxed">
                      {tenant.special_requirements}
                    </p>
                  </div>
                )}

                {tenant.notes && (
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Broker Notes
                    </span>
                    <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {tenant.notes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Contact & Lead Status (1 col on lg) */}
        <div className="space-y-6">
          {/* Tenant Contact Information */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Tenant Contact</CardTitle>
              <CardDescription className="text-xs">
                Lead communication channels
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {tenant.name}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {tenant.contact}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                <a
                  href={`tel:${tenant.contact}`}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-muted hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
                <a
                  href={tenantWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-muted hover:bg-muted text-muted-foreground text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Next Follow-up Card & Quick Date Control */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  Next Follow-up
                </CardTitle>
                {isOverdue && (
                  <Badge variant="outline" className="text-xs font-semibold bg-status-danger text-status-danger-foreground border-status-danger-border">
                    Overdue
                  </Badge>
                )}
                {isDueToday && (
                  <Badge variant="outline" className="text-xs font-semibold bg-status-warning text-status-warning-foreground border-status-warning-border">
                    Due today
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs">
                {followUp ? (
                  <span>Scheduled for: <strong className="text-foreground">{formatDate(followUp)}</strong></span>
                ) : (
                  <span>No follow-up set</span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="quick-follow-up" className="text-xs font-medium text-muted-foreground block">
                  Update Follow-up Date
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    id="quick-follow-up"
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="h-8 text-xs"
                    disabled={isUpdatingFollowUp}
                  />
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
                    disabled={isUpdatingFollowUp || followUpDate === (tenant.next_follow_up || '') || !followUpDate}
                    onClick={() => handleSaveFollowUp(followUpDate || null)}
                  >
                    {isUpdatingFollowUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Set'}
                  </Button>
                  {(tenant.next_follow_up || followUpDate) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs text-muted-foreground hover:text-muted-foreground hover:bg-muted border-border shrink-0"
                      disabled={isUpdatingFollowUp}
                      onClick={() => handleSaveFollowUp(null)}
                      title="Clear follow-up date"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Matches link */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                Matches
              </CardTitle>
              <CardDescription className="text-xs">
                Search all inventory with fine-grained filters
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Link href="/matching">
                <Button className="w-full text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground">
                  Open matches
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Matching Properties Section: Up to 5 available properties with score >= 50 */}
      <Card className="border-border">
        <CardHeader className="pb-4 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <span>Matching Properties</span>
                  {matchingProperties.length > 0 && (
                    <Badge variant="outline" className="text-xs text-muted-foreground border-border">
                      {matchingProperties.length} unit{matchingProperties.length > 1 ? 's' : ''} (≥ 50%)
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Available listings compatible with this tenant&apos;s budget and preferences
                </CardDescription>
              </div>
            </div>

            <Link href="/matching">
              <Button variant="ghost" size="sm" className="text-xs gap-1">
                View matches <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-card space-y-3">
          {matchingProperties.length === 0 ? (
            <p className="text-muted-foreground">No matching properties found.</p>
          ) : (
            matchingProperties.map(({ property, result }) => {
              const ownerCleanPhone = phoneLinkDigits(property.owner_contact);
              const ownerWaUrl = `https://wa.me/${ownerCleanPhone}?text=Hi%20${encodeURIComponent(property.owner_name)},%20I%20have%20a%20prospective%20tenant%20(${encodeURIComponent(tenant.name)})%20interested%20in%20your%20${encodeURIComponent(property.type)}%20at%20${encodeURIComponent(property.location)}.`;

              return (
                <div
                  key={property.id}
                  className="p-4 rounded-md border border-border bg-background hover:bg-muted transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/properties/${property.id}`}
                        className="text-sm font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1"
                      >
                        <span>{property.type} in {property.location}</span>
                        <ArrowUpRight className="w-3 h-3 text-muted-foreground" />
                      </Link>
                      <Badge
                        variant="outline"
                        className="text-[11px] font-semibold text-muted-foreground border-border"
                      >
                        {formatCurrency(Number(property.rent))}/mo
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Deposit: {formatCurrency(Number(property.deposit))} • {property.furnishing}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="truncate">{property.location}</span>
                      <span>•</span>
                      <span>Available: {property.is_immediate ? 'Immediate' : formatDate(property.available_from)}</span>
                      <span>•</span>
                      <span>Owner: {property.owner_name}</span>
                    </div>

                    {/* Reasons preview */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {result.reasons.slice(0, 3).map((r, i) => (
                        <span
                          key={i}
                          className={`text-[10px] px-2 py-0.5 rounded-md border ${
                            r.positive
                              ? 'bg-status-success text-status-success-foreground border-status-success-border'
                              : 'bg-status-danger text-status-danger-foreground border-status-danger-border'
                          }`}
                        >
                          {r.text}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Score & Actions */}
                  <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
                    <div className="text-right">
                      <div
                        className={`text-sm font-bold px-2.5 py-1 rounded-md border inline-block ${
                          result.score >= 80
                            ? 'bg-status-success text-status-success-foreground border-status-success-border'
                            : 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border'
                        }`}
                      >
                        {result.score}%
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{result.tierLabel}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${property.owner_contact}`}
                        className="p-2 rounded-md bg-card border border-border hover:bg-muted text-muted-foreground transition-colors"
                        title="Call owner"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={ownerWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-md bg-muted hover:bg-muted text-muted-foreground border border-border transition-colors"
                        title="WhatsApp owner"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                      <Link href={`/properties/${property.id}`}>
                        <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Edit Tenant Dialog Modal */}
      {isEditing && (
        <EditTenantDialog
          tenant={tenant}
          open={isEditing}
          onOpenChange={(isOpen) => setIsEditing(isOpen)}
          onTenantUpdated={(updated) => {
            setTenant(updated);
            setIsEditing(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
