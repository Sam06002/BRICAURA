'use client';

import { RecordFollowUp } from './record-follow-up';
import { RecordBreadcrumb } from './dashboard-shell';
import { PageControlBar } from './page-control-bar';

import { phoneLinkDigits } from '@/lib/phone';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Property, Tenant, PropertyStatus } from '@/types';
import type { MatchResult } from '@/lib/matching';
import { updateProperty, deleteProperty } from '@/app/actions/properties';
import { EditPropertyDialog } from '@/components/edit-property-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency, formatDate } from '@/utils';
import {
  Phone,
  MessageCircle,
  ExternalLink,
  Pencil,
  Trash2,
  IndianRupee,
  ShieldCheck,
  Armchair,
  CheckCircle2,
  Share2,
  FolderOpen,
  Globe,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';

interface PropertyDetailViewProps {
  initialProperty: Property;
  matchingTenants: Array<{
    tenant: Tenant;
    result: MatchResult;
  }>;
}

export function PropertyDetailView({
  initialProperty,
  matchingTenants,
}: PropertyDetailViewProps) {
  const router = useRouter();
  const [property, setProperty] = useState<Property>(initialProperty);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [, startTransition] = useTransition();
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const cleanPhone = phoneLinkDigits(property.owner_contact);

  // Status Change
  const handleStatusChange = (newStatus: PropertyStatus) => {
    setIsUpdatingStatus(true);
    startTransition(async () => {
      const res = await updateProperty(property.id, { status: newStatus });
      setIsUpdatingStatus(false);
      if (res.success) {
        setProperty((prev) => ({ ...prev, status: newStatus }));
        router.refresh();
      }
    });
  };

  // Delete
  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this property listing? This action cannot be undone.')) {
      return;
    }
    setIsDeleting(true);
    const res = await deleteProperty(property.id);
    if (res.success) {
      router.push('/properties');
    } else {
      setIsDeleting(false);
      alert(res.error || 'Failed to delete property');
    }
  };

  // WhatsApp link for owner
  const isWhatsAppPhotoSource = property.photo_source_type === 'WhatsApp';
  const ownerWaUrl = isWhatsAppPhotoSource && property.photo_link && property.photo_link.startsWith('http')
    ? property.photo_link
    : `https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(property.owner_name)},%20inquiring%20about%20your%20${encodeURIComponent(property.type)}%20property%20at%20${encodeURIComponent(property.location)}.`;

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'Facebook':
        return <Share2 className="w-4 h-4 text-muted-foreground" />;
      case 'Google Drive':
        return <FolderOpen className="w-4 h-4 text-muted-foreground" />;
      case 'Website':
        return <Globe className="w-4 h-4 text-muted-foreground" />;
      case 'WhatsApp':
        return <MessageCircle className="w-4 h-4 text-muted-foreground" />;
      default:
        return <ExternalLink className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-4">
      <RecordBreadcrumb title={property.type + " in " + property.location} />
      <PageControlBar title={property.type + " in " + property.location} action={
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
        value={property.status}
        onValueChange={(val) => {
          if (val) handleStatusChange(val as PropertyStatus);
        }}
        disabled={isUpdatingStatus}
      >
        <SelectTrigger aria-label="Record status" className="h-7 text-xs px-2.5 w-[140px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Available">Available</SelectItem>
          <SelectItem value="Under Discussion">Under Discussion</SelectItem>
          <SelectItem value="Rented">Rented</SelectItem>
        </SelectContent>
      </Select>
        <a
          href={`tel:${property.owner_contact}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-foreground text-xs font-semibold transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-muted-foreground" />
          Call Owner
        </a>

        <a
          href={ownerWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-muted-foreground text-xs font-semibold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5 text-muted-foreground" />
          WhatsApp Owner
        </a>

        {/* View Photos: only if photo_link is set */}
        {property.photo_link && (
          <a
            href={property.photo_link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-muted-foreground text-xs font-semibold transition-colors"
          >
            {getSourceIcon(property.photo_source_type)}
            View Photos
            <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
          </a>
        )}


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
        <Badge
          variant="outline"
          className="text-sm font-semibold text-muted-foreground border-border"
        >
          {property.type}
        </Badge>
      </div>
      <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
        <span>{property.location}</span>
      </p>
      </div>

      <RecordFollowUp kind="properties" id={property.id} lastContact={initialProperty.last_contact_at} visit={initialProperty.visit_on} />

      {/* Main Details Grid: Mobile in 1 column, lg in 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Financials & Specs (2 cols on lg) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Financials & Availability */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Property Specifications</CardTitle>
              <CardDescription className="text-xs">
                Pricing, deposit, and move-in terms
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-muted-foreground" />
                  Monthly Rent
                </span>
                <p className="text-xl sm:text-2xl font-bold text-foreground">
                  {formatCurrency(Number(property.rent))}
                </p>
                <span className="text-[11px] text-muted-foreground">per month</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-muted-foreground" />
                  Security Deposit
                </span>
                <p className="text-xl sm:text-2xl font-bold text-foreground">
                  {formatCurrency(Number(property.deposit))}
                </p>
                <span className="text-[11px] text-muted-foreground">refundable</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Armchair className="w-3 h-3 text-muted-foreground" />
                  Furnishing
                </span>
                <p className="text-base sm:text-lg font-bold text-foreground">
                  {property.furnishing}
                </p>
                <span className="text-[11px] text-muted-foreground">status</span>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  Availability
                </span>
                <p className="text-base sm:text-lg font-bold text-foreground">
                  {property.is_immediate ? 'Immediate' : formatDate(property.available_from)}
                </p>
                {property.is_immediate && (
                  <Badge variant="outline" className="text-[10px] bg-status-success text-status-success-foreground border-status-success-border">
                    Ready to move
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Amenities */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Amenities & Features</CardTitle>
              <CardDescription className="text-xs">
                Included comforts and building infrastructure
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card">
              {property.amenities && property.amenities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-muted text-foreground text-xs font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground" />
                      {amenity}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No amenities specified for this property.</p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {property.notes && (
            <Card className="border-border">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-base font-bold">Broker Notes</CardTitle>
                <CardDescription className="text-xs">
                  Internal notes and property details
                </CardDescription>
              </CardHeader>
              <CardContent className="p-card">
                <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {property.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Owner & Photo Reference (1 col on lg) */}
        <div className="space-y-6">
          {/* Owner Information */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Owner Contact</CardTitle>
              <CardDescription className="text-xs">
                Direct landlord details for negotiation
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0">
                  {property.owner_id ? (
                    <Link
                      href={`/owners/${property.owner_id}`}
                      className="text-sm font-bold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1 truncate"
                    >
                      <span className="truncate">{property.owner_name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                  ) : (
                    <p className="text-sm font-bold text-foreground truncate">
                      {property.owner_name}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {property.owner_contact}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                <a
                  href={`tel:${property.owner_contact}`}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-muted hover:bg-muted text-foreground text-xs font-semibold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
                <a
                  href={ownerWaUrl}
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

          {/* Photo Reference Card */}
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Photo Reference</CardTitle>
              <CardDescription className="text-xs">
                External media repository
              </CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Source Platform</span>
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  {getSourceIcon(property.photo_source_type)}
                  {property.photo_source_type}
                </span>
              </div>

              {property.photo_link ? (
                <div className="space-y-2 pt-2 border-t border-border">
                  <p className="text-[11px] text-muted-foreground break-all font-mono line-clamp-2">
                    {property.photo_link}
                  </p>
                  <a
                    href={property.photo_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-colors"
                  >
                    Open Photo Link
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <p className="text-muted-foreground">No photo link added.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Matching Tenants Section: Up to 5 open tenants with score >= 50 */}
      <Card className="border-border">
        <CardHeader className="pb-4 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <div>
                <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <span>Matching Tenants</span>
                  {matchingTenants.length > 0 && (
                    <Badge variant="outline" className="text-xs text-muted-foreground border-border">
                      {matchingTenants.length} match{matchingTenants.length > 1 ? 'es' : ''} (≥ 50%)
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="text-xs">
                  Active tenant inquiries compatible with this property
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
          {matchingTenants.length === 0 ? (
            <p className="text-muted-foreground">No matching tenants found.</p>
          ) : (
            matchingTenants.map(({ tenant, result }) => {
              const tenantCleanPhone = phoneLinkDigits(tenant.contact);
              const tenantWaUrl = `https://wa.me/${tenantCleanPhone}?text=Hi%20${encodeURIComponent(tenant.name)},%20I%20found%20a%20great%20${encodeURIComponent(property.type)}%20property%20at%20${encodeURIComponent(property.location)}%20for%20${encodeURIComponent(formatCurrency(Number(property.rent)))}/mo%20that%20matches%20your%20requirements!`;

              return (
                <div
                  key={tenant.id}
                  className="p-4 rounded-md border border-border bg-background hover:bg-muted transition-colors flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/tenants/${tenant.id}`}
                        className="text-sm font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1"
                      >
                        <span>{tenant.name}</span>
                        <ArrowUpRight className="w-3 h-3 text-muted-foreground" />
                      </Link>
                      <Badge
                        variant="outline"
                        className="text-[11px] font-semibold text-muted-foreground border-border"
                      >
                        Budget: {formatCurrency(Number(tenant.budget_min))} - {formatCurrency(Number(tenant.budget_max))}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Prefers: {tenant.preferred_type.join(', ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="truncate">{tenant.preferred_locations.join(', ')}</span>
                      {tenant.move_in_date && (
                        <>
                          <span>•</span>
                          <span>Move-in: {formatDate(tenant.move_in_date)}</span>
                        </>
                      )}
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
                        href={`tel:${tenant.contact}`}
                        className="p-2 rounded-md bg-card border border-border hover:bg-muted text-muted-foreground transition-colors"
                        title="Call tenant"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={tenantWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-md bg-muted hover:bg-muted text-muted-foreground border border-border transition-colors"
                        title="WhatsApp tenant"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                      <Link href={`/tenants/${tenant.id}`}>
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

      {/* Edit Property Dialog Modal */}
      {isEditing && (
        <EditPropertyDialog
          property={property}
          open={isEditing}
          onOpenChange={(isOpen) => setIsEditing(isOpen)}
          onPropertyUpdated={(updated) => {
            setProperty(updated);
            setIsEditing(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
