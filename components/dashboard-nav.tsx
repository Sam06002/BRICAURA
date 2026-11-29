'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, LayoutDashboard, Search, Settings, UserCheck, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const groups = [
  { label: 'Pipeline', items: [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { title: 'Tenants', href: '/tenants', icon: Users },
    { title: 'Matches', href: '/matching', icon: Search },
  ] },
  { label: 'Records', items: [
    { title: 'Properties', href: '/properties', icon: Building2 },
    { title: 'Owners', href: '/owners', icon: UserCheck },
  ] },
  { label: 'Settings', items: [
    { title: 'Account', href: '/settings', icon: Settings },
  ] },
];

export const workspacePages = groups.flatMap(group => group.items.map(({ title, href }) => ({ title, href })));

export function DashboardNav({ mobile = false, collapsed = false }: { mobile?: boolean; collapsed?: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Workspace" className={cn(
      mobile ? 'flex gap-1 overflow-x-auto border-b bg-card px-3 py-1 md:hidden' : 'space-y-4 px-2 py-3',
    )}>
      {groups.map(group => (
        <div key={group.label} className={mobile ? 'contents' : 'space-y-1'} role={mobile ? undefined : 'group'} aria-label={mobile ? undefined : group.label}>
          {!mobile && !collapsed && <p className="px-2 text-xs font-medium text-muted-foreground">{group.label}</p>}
          {group.items.map(item => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                title={collapsed ? item.title : undefined} aria-label={collapsed ? item.title : undefined}
                className={cn('flex h-9 items-center gap-2 rounded-md px-2 text-sm font-medium whitespace-nowrap',
                  collapsed && 'justify-center',
                  active ? 'bg-secondary text-primary' : 'text-foreground hover:bg-muted')}>
                <item.icon aria-hidden="true" className="size-4 shrink-0" />
                {!collapsed && item.title}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
