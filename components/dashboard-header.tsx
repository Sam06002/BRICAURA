'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { workspacePages } from './dashboard-nav';
import { DashboardNewMenu } from './dashboard-new-menu';
import { WorkspaceSearch } from './workspace-search';
import { signOut } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User, LogOut } from 'lucide-react';

interface DashboardHeaderProps {
  userEmail?: string;
  recordTitle?: string;
}

export function DashboardHeader({ userEmail, recordTitle }: DashboardHeaderProps) {
  const pathname = usePathname();
  const section = workspacePages.find(page => pathname === page.href || pathname.startsWith(page.href + '/'));
  return (
    <header className="sticky top-0 z-40 grid h-12 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b bg-card px-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:px-page">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
        {section && (recordTitle ? <>
          <Link href={section.href} className="shrink-0">{section.title}</Link>
          <span aria-hidden="true" className="text-muted-foreground">/</span>
          <span aria-current="page" className="truncate" title={recordTitle}>{recordTitle}</span>
        </> : <span aria-current="page" className="truncate">{section.title}</span>)}
      </nav>
      <div className="flex justify-center"><WorkspaceSearch /></div>
      <div className="flex min-w-0 items-center justify-end gap-2">
        <DashboardNewMenu />
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button aria-label="Account menu" variant="outline" size="sm" className="max-w-full gap-2 text-xs">
                <User aria-hidden="true" className="size-4" />
                <span className="hidden truncate lg:inline font-normal">{userEmail || 'Agent'}</span>
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-xs font-medium leading-none text-foreground">
                  Signed In
                </p>
                <p className="text-xs leading-none text-muted-foreground truncate">
                  {userEmail}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void signOut()} className="text-muted-foreground cursor-pointer">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
