'use client';

import { useEffect, useMemo, useRef, useState, useTransition, type InputHTMLAttributes, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable, type ColumnDef, type RowSelectionState, type SortingState } from '@tanstack/react-table';
import { ChevronDown } from 'lucide-react';
import { updateSelectedRecords } from '@/app/actions/record-bulk';
import { emptyRecordFilters, isProperty, recordMatchesFilters, recordName, type RecordFilters, type WorkspaceRecord } from '@/lib/record-filters';
import { propertyStatusSchema } from '@/lib/validations/property';
import { tenantStatusSchema } from '@/lib/validations/tenant';
import type { Owner, Tenant } from '@/types';
import { formatCurrency, formatDate } from '@/utils';
import { PageControlBar } from './page-control-bar';
import { RecordFilterBar } from './record-filters';
import { WorkspaceRecordDrawer } from './workspace-record-drawer';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

function SelectionCheckbox({ title, mixed, ...props }: InputHTMLAttributes<HTMLInputElement> & { mixed?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = !!mixed; }, [mixed]);
  return <input ref={ref} type="checkbox" aria-label={title} title={title} className="size-3.5 accent-zinc-700" {...props} />;
}

function StatusBadge({ status }: { status: string }) {
  const tone = ['Available', 'Site Visit Done'].includes(status) ? 'bg-status-success text-status-success-foreground'
    : ['Under Discussion', 'Negotiating'].includes(status) ? 'bg-status-warning text-status-warning-foreground'
    : status === 'Lost' ? 'bg-status-danger text-status-danger-foreground' : 'bg-status-neutral text-status-neutral-foreground';
  return <span className={'rounded-md px-2 py-0.5 text-xs font-medium ' + tone}>{status}</span>;
}

type Props = {
  kind: 'properties' | 'tenants';
  records: WorkspaceRecord[];
  owners?: Owner[];
  createAction: ReactNode;
};

export function RecordWorkspace({ kind, records, owners = [], createAction }: Props) {
  const router = useRouter();
  const property = kind === 'properties';
  const statuses = property ? propertyStatusSchema.options : tenantStatusSchema.options;
  const [filters, setFilters] = useState<RecordFilters>(emptyRecordFilters);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [drawerId, setDrawerId] = useState<string>();
  const [kanban, setKanban] = useState(false);
  const [notice, setNotice] = useState('');
  const [pending, startTransition] = useTransition();
  const returnFocus = useRef<HTMLElement | null>(null);
  const filtered = useMemo(() => records.filter(record => recordMatchesFilters(record, filters)), [records, filters]);
  const drawer = records.find(record => record.id === drawerId);

  function openRecord(id: string, trigger: HTMLElement) {
    returnFocus.current = trigger;
    setDrawerId(id);
  }

  const columns = useMemo<ColumnDef<WorkspaceRecord>[]>(() => [
    {
      id: 'select', enableHiding: false, enableSorting: false,
      header: ({ table }) => <SelectionCheckbox title="Select all rows on this page" checked={table.getIsAllPageRowsSelected()}
        mixed={table.getIsSomePageRowsSelected()} onChange={table.getToggleAllPageRowsSelectedHandler()} />,
      cell: ({ row }) => <SelectionCheckbox title={'Select ' + recordName(row.original)} checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} />,
    },
    {
      id: 'name', enableHiding: false, accessorFn: recordName, header: property ? 'Property' : 'Tenant',
      cell: ({ row }) => <button type="button" className="max-w-52 truncate text-left font-medium text-primary hover:underline"
        onClick={event => openRecord(row.original.id, event.currentTarget)} title={recordName(row.original)}>{recordName(row.original)}</button>,
    },
    { accessorKey: 'status', header: property ? 'Status' : 'Stage', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'type', header: 'Type',
      accessorFn: record => isProperty(record) ? record.type : record.preferred_type.join(', '),
    },
    {
      id: 'price', header: property ? 'Rent' : 'Budget',
      accessorFn: record => isProperty(record) ? record.rent : record.budget_min,
      cell: ({ row: { original } }) => isProperty(original) ? formatCurrency(original.rent) : formatCurrency(original.budget_min) + ' – ' + formatCurrency(original.budget_max),
    },
    property
      ? { id: 'owner', header: 'Owner', accessorFn: record => isProperty(record) ? record.owner_name : '' }
      : { id: 'location', header: 'Locations', accessorFn: record => isProperty(record) ? record.location : record.preferred_locations.join(', ') },
    {
      id: 'lastContact', header: 'Last contact', accessorFn: record => record.last_contact_at ?? '',
      cell: ({ row }) => row.original.last_contact_at ? formatDate(row.original.last_contact_at) : '—',
    },
  ], [property]);

  const table = useReactTable({
    data: filtered, columns, getRowId: row => row.id,
    state: { sorting, rowSelection: selection }, onSortingChange: setSorting, onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
  });
  const selected = table.getSelectedRowModel().flatRows.map(row => row.id);

  function applyBulk(operation: { type: 'delete' } | { type: 'status'; value: string }) {
    if (operation.type === 'delete' && !window.confirm(`Delete ${selected.length} selected records? This cannot be undone.`)) return;
    setNotice('');
    startTransition(async () => {
      try {
        const result = await updateSelectedRecords({ kind, ids: selected, operation });
        if (result.error) { setNotice(result.error); return; }
        setNotice(`${result.count ?? 0} of ${selected.length} records ${operation.type === 'delete' ? 'deleted' : 'updated'}.`);
        setSelection({});
        router.refresh();
      } catch {
        setNotice('The selected records could not be updated. Please try again.');
      }
    });
  }

  return (
    <div className={'space-y-3' + (selected.length ? ' pb-20' : '')}>
      <PageControlBar title={property ? 'Properties' : 'Tenant Leads & Pipeline'} action={createAction}
        tools={<>
          {!property && <div className="flex rounded-md border bg-card p-1" aria-label="View mode" role="group">
            <Button size="sm" variant={kanban ? 'ghost' : 'secondary'} aria-pressed={!kanban} onClick={() => setKanban(false)}>Table</Button>
            <Button size="sm" variant={kanban ? 'secondary' : 'ghost'} aria-pressed={kanban} onClick={() => { setKanban(true); setSelection({}); }}>Kanban</Button>
          </div>}
          {!kanban && <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="gap-1" />}>Columns <ChevronDown aria-hidden="true" className="size-3" /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table.getAllLeafColumns().filter(column => column.getCanHide()).map(column => (
                <DropdownMenuItem key={column.id} onClick={() => column.toggleVisibility()}
                >
                  {column.getIsVisible() ? 'Hide ' : 'Show '}{String(column.columnDef.header)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>}
        </>} />
      <RecordFilterBar kind={kind} filters={filters} statuses={statuses} onChange={next => {
        setFilters(next);
        setSelection({});
        table.resetPageIndex();
      }} />

      {kanban ? (
        <div className="flex gap-3 overflow-x-auto pb-2" aria-label="Tenant pipeline">
          {statuses.map(stage => {
            const stageTenants = (filtered as Tenant[]).filter(tenant => tenant.status === stage);
            return (
              <section key={stage} className="w-56 shrink-0 rounded-md border bg-muted p-2" aria-label={stage}>
                <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-semibold">{stage}
                  <span className="text-xs text-muted-foreground">{stageTenants.length}</span>
                </h2>
                <ul className="space-y-2">
                  {stageTenants.map(tenant => (
                    <li key={tenant.id}>
                      <button type="button" onClick={event => openRecord(tenant.id, event.currentTarget)}
                        className="block w-full space-y-0.5 rounded-md border bg-card p-2 text-left hover:bg-background">
                        <p className="truncate text-sm font-semibold">{tenant.name}</p>
                        <p className="text-xs">{formatCurrency(tenant.budget_min)} – {formatCurrency(tenant.budget_max)}</p>
                        <p className="text-xs text-muted-foreground">Last contact: {tenant.last_contact_at ? formatDate(tenant.last_contact_at) : 'Not recorded'}</p>
                      </button>
                    </li>
                  ))}
                </ul>
                {!stageTenants.length && <p className="px-1 text-xs text-muted-foreground">No tenants.</p>}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <div className="rounded-md border bg-card">
            <Table aria-label={property ? 'Properties' : 'Tenants'} containerClassName="max-h-[calc(100dvh-16rem)] min-h-32 overflow-auto">
              <TableHeader className="sticky top-0 z-10 bg-card">
                {table.getHeaderGroups().map(group => (
                  <TableRow key={group.id} className="hover:bg-card">
                    {group.headers.map(header => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <TableHead key={header.id} scope="col" className="h-10"
                          aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}>
                          {header.column.getCanSort() ? (
                            <button type="button" className="inline-flex items-center gap-1 text-left" onClick={header.column.getToggleSortingHandler()}>
                              {flexRender(header.column.columnDef.header, header.getContext())}
                              <span aria-hidden="true" className="text-muted-foreground">{sorted === 'asc' ? '↑' : sorted === 'desc' ? '↓' : '↕'}</span>
                            </button>
                          ) : flexRender(header.column.columnDef.header, header.getContext())}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map(row => (
                  <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}
                    className="h-10 cursor-pointer hover:bg-secondary"
                    onClick={event => {
                      if ((event.target as HTMLElement).closest('button, a, input')) return;
                      openRecord(row.id, event.currentTarget.querySelector<HTMLElement>('button') ?? event.currentTarget);
                    }}>
                    {row.getVisibleCells().map(cell => (
                      <TableCell key={cell.id} className="h-10 max-w-56 overflow-hidden text-ellipsis px-2 py-0">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
                {!filtered.length && <TableRow><TableCell colSpan={table.getVisibleLeafColumns().length} className="py-4 text-muted-foreground">No records match these filters.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <p>{filtered.length} {filtered.length === 1 ? 'record' : 'records'}</p>
            {table.getPageCount() > 1 && <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>Previous</Button>
              <span>Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}</span>
              <Button variant="outline" size="sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>Next</Button>
            </div>}
          </footer>
        </>
      )}
      {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
      {!kanban && selected.length > 0 && (
        <div role="toolbar" aria-label="Bulk actions"
          className="fixed inset-x-2 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center gap-2 rounded-md border bg-card p-2">
          <span className="px-1 font-medium">{selected.length} selected</span>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button size="sm" disabled={pending} />}>Change status</DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {statuses.map(status => <DropdownMenuItem key={status} onClick={() => applyBulk({ type: 'status', value: status })}>{status}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" variant="outline" disabled={pending} onClick={() => applyBulk({ type: 'delete' })}>Delete</Button>
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => setSelection({})}>Clear selection</Button>
        </div>
      )}
      {drawer && <WorkspaceRecordDrawer key={drawer.id} record={drawer} owners={owners} returnFocus={returnFocus} onClose={() => setDrawerId(undefined)} />}
    </div>
  );
}
