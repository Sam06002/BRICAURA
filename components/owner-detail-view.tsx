'use client';

import { RecordBreadcrumb } from './dashboard-shell';
import { PageControlBar } from './page-control-bar';

import { phoneLinkDigits } from '@/lib/phone';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Owner, Property } from '@/types';
import { deleteOwner } from '@/app/actions/owners';
import { EditOwnerDialog } from '@/components/edit-owner-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/utils';
import {
  ArrowUpRight,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react';

interface OwnerDetailViewProps {
  initialOwner: Owner;
  properties: Property[];
}

export function OwnerDetailView({ initialOwner, properties }: OwnerDetailViewProps) {
  const router = useRouter();
  const [owner, setOwner] = useState<Owner>(initialOwner);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const cleanPhone = phoneLinkDigits(owner.phone);
  const waUrl = `https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(owner.name)},%20following%20up%20regarding%20your%20property%20listing%20with%20BRICAURA.`;

  const handleDelete = async () => {
    if (
      !confirm(
        'Are you sure you want to delete this owner? Linked properties will remain in inventory but unlinked from this owner.'
      )
    ) {
      return;
    }
    setIsDeleting(true);
    const res = await deleteOwner(owner.id);
    if (res.success) {
      router.push('/owners');
    } else {
      setIsDeleting(false);
      alert(res.error || 'Failed to delete owner');
    }
  };

  const getStatusBadgeClass = (status: Property['status']) => {
    switch (status) {
      case 'Available':
        return 'bg-status-success text-status-success-foreground border-status-success-border';
      case 'Under Discussion':
        return 'bg-status-warning text-status-warning-foreground border-status-warning-border';
      case 'Rented':
        return 'bg-status-neutral text-status-neutral-foreground border-status-neutral-border';
    }
  };

  return (
    <div className="space-y-4">
      <RecordBreadcrumb title={owner.name} />
      <PageControlBar title={owner.name} action={
        <Button
          size="sm"
          onClick={() => setIsEditing(true)}
          className="gap-1.5 text-xs"
        >
          <Pencil className="w-3.5 h-3.5" />
          Edit
        </Button>
      } tools={<>
        <a
          href={`tel:${owner.phone}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-muted hover:bg-muted text-foreground text-xs font-semibold transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-muted-foreground" />
          Call
        </a>

        <a
          href={waUrl}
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
        <Badge
          variant="outline"
          className="text-xs font-semibold text-muted-foreground border-border"
        >
          {properties.length} {properties.length === 1 ? 'Property' : 'Properties'}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Added on {formatDate(owner.created_at)}
        </span>
      </div>
      <p className="text-xs sm:text-sm text-muted-foreground font-mono">{owner.phone}</p>
      </div>

      {/* Owner Details + Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Owner Contact & Notes */}
        <div className="space-y-6">
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-base font-bold">Contact Information</CardTitle>
              <CardDescription className="text-xs">Direct landlord details</CardDescription>
            </CardHeader>
            <CardContent className="p-card space-y-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {owner.name}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">{owner.phone}</p>
                </div>
              </div>

              {owner.email && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
                  <a href={`mailto:${owner.email}`} className="hover:text-primary truncate">
                    {owner.email}
                  </a>
                </div>
              )}

              {owner.notes && (
                <div className="pt-2 border-t border-border space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Notes
                  </span>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {owner.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right (2 cols): Properties Owned */}
        <div className="lg:col-span-2">
          <Card className="border-border">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold">Owned Properties</CardTitle>
                  <CardDescription className="text-xs">
                    All rental listings linked to {owner.name}
                  </CardDescription>
                </div>
                <Link href="/properties">
                  <Button variant="ghost" size="sm" className="text-xs gap-1">
                    All Properties <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-card space-y-3">
              {properties.length === 0 ? (
                <p className="text-muted-foreground">No properties linked yet.</p>
              ) : (
                properties.map((property) => (
                  <Link
                    key={property.id}
                    href={`/properties/${property.id}`}
                    className="group block p-3.5 rounded-md border border-border bg-background hover:bg-muted transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="text-[11px] font-semibold text-muted-foreground border-border"
                          >
                            {property.type}
                          </Badge>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${getStatusBadgeClass(
                              property.status
                            )}`}
                          >
                            {property.status}
                          </span>
                          <span className="text-sm font-bold text-foreground">
                            {formatCurrency(Number(property.rent))}/mo
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                          <span className="truncate group-hover:text-primary transition-colors">
                            {property.location}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                        <span>{property.furnishing}</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:text-primary transition-colors" />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {isEditing && (
        <EditOwnerDialog
          owner={owner}
          open={isEditing}
          onOpenChange={(isOpen) => setIsEditing(isOpen)}
          onOwnerUpdated={(updated) => {
            setOwner(updated);
            setIsEditing(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

