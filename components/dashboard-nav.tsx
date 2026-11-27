'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCheck,
  Sparkles,
} from 'lucide-react';

const navItems = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Properties',
    href: '/properties',
    icon: Building2,
  },
  {
    title: 'Owners',
    href: '/owners',
    icon: UserCheck,
  },
  {
    title: 'Tenants',
    href: '/tenants',
    icon: Users,
  },
  {
    title: 'Smart Matchmaker',
    href: '/matching',
    icon: Sparkles,
  },
];

export function DashboardNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  const links = navItems.map(item => {
    const active = pathname === item.href || pathname.startsWith(item.href + '/');
    return (
      <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
          mobile && 'shrink-0 whitespace-nowrap',
          active
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
        )}>
        <item.icon aria-hidden="true" className="size-4" />
        {item.title}
      </Link>
    );
  });

  if (mobile) {
    return (
      <nav aria-label="Workspace" className="flex gap-1 overflow-x-auto border-b bg-background px-3 py-2 md:hidden">
        {links}
      </nav>
    );
  }

  return (
    <div className="flex h-full w-64 flex-col border-r bg-background">
      <Link href="/dashboard" className="flex items-center gap-3 border-b p-6 text-lg font-bold">
        <Building2 aria-hidden="true" className="size-5 text-indigo-600" /> BRICAURA
      </Link>
      <nav aria-label="Workspace" className="space-y-1 p-4">{links}</nav>
    </div>
  );
}
