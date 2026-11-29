'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

const AddOwnerDialog = dynamic(() => import('./add-owner-dialog').then(module => module.AddOwnerDialog));
const AddPropertyDialog = dynamic(() => import('./add-property-dialog').then(module => module.AddPropertyDialog));
const AddTenantDialog = dynamic(() => import('./add-tenant-dialog').then(module => module.AddTenantDialog));

export function DashboardNewMenu() {
  const router = useRouter();
  const trigger = useRef<HTMLButtonElement>(null);
  const [record, setRecord] = useState<'property' | 'tenant' | 'owner'>();
  const close = (open: boolean) => {
    if (!open) {
      setRecord(undefined);
      requestAnimationFrame(() => trigger.current?.focus());
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button ref={trigger} size="sm" className="gap-1" />}>
          New <ChevronDown aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setRecord('property')}>Property</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setRecord('tenant')}>Tenant</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setRecord('owner')}>Owner</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {record === 'property' && <AddPropertyDialog controlledOpen onControlledOpenChange={close} onPropertyAdded={() => router.refresh()} />}
      {record === 'tenant' && <AddTenantDialog controlledOpen onControlledOpenChange={close} onTenantAdded={() => router.refresh()} />}
      {record === 'owner' && <AddOwnerDialog controlledOpen onControlledOpenChange={close} onOwnerAdded={() => router.refresh()} />}
    </>
  );
}
