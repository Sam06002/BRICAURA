'use client';

import { AddOwnerDialog } from './add-owner-dialog';
import { PageControlBar } from './page-control-bar';

import { phoneLinkDigits } from '@/lib/phone';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import type { OwnerWithStats } from '@/types';
import { deleteOwner } from '@/app/actions/owners';
import { EditOwnerDialog } from '@/components/edit-owner-dialog';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Phone,
  MessageCircle,
  Pencil,
  Trash2,
  Search,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';

interface OwnerListProps {
  initialOwners: OwnerWithStats[];
}

export function OwnerList({ initialOwners }: OwnerListProps) {
  const [owners, setOwners] = useState<OwnerWithStats[]>(initialOwners);
  const [search, setSearch] = useState('');
  const [, startTransition] = useTransition();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [editingOwner, setEditingOwner] = useState<OwnerWithStats | null>(null);

  if (owners !== initialOwners && initialOwners.length !== owners.length) {
    setOwners(initialOwners);
  }


  const handleDelete = (id: string) => {
    if (
      !confirm(
        'Are you sure you want to delete this owner? Linked properties will remain intact but unlinked from this owner record.'
      )
    ) {
      return;
    }
    setLoadingId(id);
    startTransition(async () => {
      const res = await deleteOwner(id);
      setLoadingId(null);
      if (res.success) {
        setOwners((prev) => prev.filter((o) => o.id !== id));
      }
    });
  };

  const filtered = owners.filter((o) => {
    const q = search.toLowerCase();
    return (
      search === '' ||
      o.name.toLowerCase().includes(q) ||
      o.phone.toLowerCase().includes(q) ||
      (o.email && o.email.toLowerCase().includes(q)) ||
      (o.notes && o.notes.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <PageControlBar title="Property Owners" action={<AddOwnerDialog />} tools={
        <div className="relative w-full sm:w-64">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search owner records"
            placeholder="Search owners by name, phone, email, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-card"
        />
      </div>
      } />

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-muted-foreground">{owners.length ? 'No owners match your search.' : 'No owners added yet.'}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((owner) => {
            const cleanPhone = phoneLinkDigits(owner.phone);
            const waUrl = `https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(owner.name)},%20following%20up%20regarding%20your%20property%20listing%20with%20BRICAURA.`;

            return (
              <Card
                key={owner.id}
                className="border-border flex flex-col justify-between overflow-hidden bg-card"
              >
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg font-bold truncate">
                        <Link
                          href={`/owners/${owner.id}`}
                          className="hover:text-primary transition-colors"
                          title="View owner profile"
                        >
                          {owner.name}
                        </Link>
                      </CardTitle>

                      <Badge
                        variant="outline"
                        className="text-[11px] font-semibold text-muted-foreground border-border shrink-0"
                      >
                        {owner.property_count} {owner.property_count === 1 ? 'property' : 'properties'}
                      </Badge>
                    </div>

                    {owner.available_count > 0 && (
                      <p className="text-xs font-medium text-muted-foreground mt-1">
                        {owner.available_count} currently available
                      </p>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                      <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>{owner.phone}</span>
                    </div>

                    {owner.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground truncate">
                        <span className="truncate">{owner.email}</span>
                      </div>
                    )}

                    {owner.notes && (
                      <p className="text-xs text-muted-foreground bg-background p-2 rounded-md line-clamp-2 mt-2">
                        {owner.notes}
                      </p>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="pt-3 border-t border-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${owner.phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted hover:bg-muted text-foreground font-medium transition-colors"
                      title="Call owner"
                    >
                      <Phone className="w-3 h-3 text-muted-foreground" />
                      <span>Call</span>
                    </a>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted hover:bg-muted text-muted-foreground font-medium transition-colors"
                      title="WhatsApp owner"
                    >
                      <MessageCircle className="w-3 h-3 text-muted-foreground" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      href={`/owners/${owner.id}`}
                      className="text-muted-foreground hover:text-primary transition-colors p-1.5 rounded-md hover:bg-muted"
                      title="View owner details"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setEditingOwner(owner)}
                      className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted"
                      title="Edit owner"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {loadingId === owner.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground p-1" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDelete(owner.id)}
                        className="text-muted-foreground hover:text-muted-foreground transition-colors p-1.5 rounded-md hover:bg-muted"
                        title="Delete owner"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {editingOwner && (
        <EditOwnerDialog
          owner={editingOwner}
          open={!!editingOwner}
          onOpenChange={(isOpen) => {
            if (!isOpen) setEditingOwner(null);
          }}
          onOwnerUpdated={(updated) => {
            setOwners((prev) =>
              prev.map((o) =>
                o.id === updated.id
                  ? { ...o, ...updated }
                  : o
              )
            );
            setEditingOwner(null);
          }}
        />
      )}
    </div>
  );
}

