'use client';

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
  Mail,
  MessageCircle,
  Pencil,
  Trash2,
  Search,
  Loader2,
  Building2,
  ArrowUpRight,
  UserCheck,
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

  const getCleanPhone = (phone: string) => phone.replace(/\D/g, '');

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
      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search owners by name, phone, email, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-white dark:bg-slate-900"
        />
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-xl border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
          <UserCheck className="w-8 h-8 mx-auto text-slate-400 mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No owners found</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {owners.length === 0
              ? 'Add an owner or create a property listing to build your owner directory.'
              : 'Try adjusting your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((owner) => {
            const cleanPhone = getCleanPhone(owner.phone);
            const waUrl = `https://wa.me/${cleanPhone}?text=Hi%20${encodeURIComponent(owner.name)},%20following%20up%20regarding%20your%20property%20listing%20with%20BRICAURA.`;

            return (
              <Card
                key={owner.id}
                className="border-slate-200 dark:border-slate-800 flex flex-col justify-between overflow-hidden hover:shadow-md transition-shadow bg-white dark:bg-slate-900"
              >
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg font-bold truncate">
                        <Link
                          href={`/owners/${owner.id}`}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                          title="View owner profile"
                        >
                          {owner.name}
                        </Link>
                      </CardTitle>

                      <Badge
                        variant="outline"
                        className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800 shrink-0"
                      >
                        <Building2 className="w-3 h-3 mr-1" />
                        {owner.property_count} {owner.property_count === 1 ? 'property' : 'properties'}
                      </Badge>
                    </div>

                    {owner.available_count > 0 && (
                      <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-1">
                        {owner.available_count} currently available
                      </p>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{owner.phone}</span>
                    </div>

                    {owner.email && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{owner.email}</span>
                      </div>
                    )}

                    {owner.notes && (
                      <p className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 p-2 rounded line-clamp-2 mt-2">
                        {owner.notes}
                      </p>
                    )}
                  </CardContent>
                </div>

                <CardFooter className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${owner.phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium transition-colors"
                      title="Call owner"
                    >
                      <Phone className="w-3 h-3 text-slate-500" />
                      <span>Call</span>
                    </a>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-medium transition-colors"
                      title="WhatsApp owner"
                    >
                      <MessageCircle className="w-3 h-3 text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      href={`/owners/${owner.id}`}
                      className="text-slate-400 hover:text-indigo-600 transition-colors p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="View owner details"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => setEditingOwner(owner)}
                      className="text-slate-400 hover:text-indigo-600 transition-colors p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Edit owner"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {loadingId === owner.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400 p-1" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDelete(owner.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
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

