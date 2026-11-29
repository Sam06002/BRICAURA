'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DashboardHeader } from './dashboard-header';
import { DashboardNav } from './dashboard-nav';
import { Button } from './ui/button';

type RecordTitle = { path: string; title: string };
const WorkspaceAccount = createContext('');
export const useWorkspaceAccount = () => useContext(WorkspaceAccount);

const RecordTitleContext = createContext<(record: RecordTitle) => void>(() => {});

export function RecordBreadcrumb({ title }: { title: string }) {
  const setTitle = useContext(RecordTitleContext);
  const path = usePathname();
  useEffect(() => { setTitle({ path, title }); }, [path, title, setTitle]);
  return null;
}

const sidebarPreference = 'bricaura.sidebarCollapsed';

export function DashboardShell({ children, userEmail, userId }: { children: ReactNode; userEmail?: string; userId: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const [record, setRecord] = useState<RecordTitle>();
  const path = usePathname();

  useEffect(() => {
    setCollapsed(localStorage.getItem(sidebarPreference) === 'true');
  }, []);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem(sidebarPreference, String(next));
  }

  return (
    <WorkspaceAccount.Provider value={userId}>
    <RecordTitleContext.Provider value={setRecord}>
      <div className="flex min-h-screen bg-background">
        <aside className="sticky top-0 hidden h-dvh shrink-0 self-start overflow-y-auto border-r bg-card md:block"
          style={{ width: collapsed ? 52 : 220 }}>
          <div className="flex h-12 items-center justify-between border-b px-2">
            {!collapsed && <Link href="/dashboard" className="px-2 font-semibold text-foreground">BRICAURA</Link>}
            <Button size="icon-sm" variant="ghost" onClick={toggleSidebar}
              className={collapsed ? 'mx-auto' : undefined} aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
            </Button>
          </div>
          <DashboardNav collapsed={collapsed} />
        </aside>
        <div className="min-w-0 flex-1">
          <DashboardHeader userEmail={userEmail} recordTitle={record?.path === path ? record.title : undefined} />
          <DashboardNav mobile />
          <main className="w-full min-w-0 p-page">{children}</main>
        </div>
      </div>
    </RecordTitleContext.Provider>
    </WorkspaceAccount.Provider>
  );
}
