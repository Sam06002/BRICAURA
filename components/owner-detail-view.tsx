'use client';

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
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
  User,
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
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 'Under Discussion':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case 'Rented':
        return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <Link
          href="/owners"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600 transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Owners
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
              >
                {properties.length} {properties.length === 1 ? 'Property' : 'Properties'}
              </Badge>
              <span className="text-xs text-slate-400">
                Added on {formatDate(owner.created_at)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {owner.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-mono">{owner.phone}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`tel:${owner.phone}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              Call
            </a>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
              WhatsApp
            </a>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              className="gap-1.5 text-xs"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="gap-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 dark:border-rose-900 dark:hover:bg-rose-950/50"
            >
              {isDeleting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Owner Details + Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Owner Contact & Notes */}
        <div className="space-y-6">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <CardTitle className="text-base font-bold">Contact Information</CardTitle>
              <CardDescription className="text-xs">Direct landlord details</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {owner.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{owner.phone}</p>
                </div>
              </div>

              {owner.email && (
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <a href={`mailto:${owner.email}`} className="hover:text-indigo-600 truncate">
                    {owner.email}
                  </a>
                </div>
              )}

              {owner.notes && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Notes
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {owner.notes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right (2 cols): Properties Owned */}
        <div className="lg:col-span-2">
          <Card className="border-slate-200 dark:border-slate-800">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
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
            <CardContent className="p-4 sm:p-6 space-y-3">
              {properties.length === 0 ? (
                <div className="text-center py-10 px-4">
                  <Building2 className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    No properties linked yet
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select this owner when adding or editing a property to link it here.
                  </p>
                </div>
              ) : (
                properties.map((property) => (
                  <Link
                    key={property.id}
                    href={`/properties/${property.id}`}
                    className="group block p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 hover:bg-slate-100/70 dark:bg-slate-900/40 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800"
                          >
                            {property.type}
                          </Badge>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                              property.status
                            )}`}
                          >
                            {property.status}
                          </span>
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {formatCurrency(Number(property.rent))}/mo
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate group-hover:text-indigo-600 transition-colors">
                            {property.location}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
                        <span>{property.furnishing}</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:text-indigo-600 transition-colors" />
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

