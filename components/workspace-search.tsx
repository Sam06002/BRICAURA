'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { searchWorkspace } from '@/app/actions/search';
import { workspacePages } from './dashboard-nav';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';

export function WorkspaceSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<{ term: string; results: Awaited<ReturnType<typeof searchWorkspace>>; failed?: boolean }>();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const term = query.trim();
  const pages = workspacePages.filter(page => page.title.toLowerCase().includes(term.toLowerCase()));
  const settled = response?.term === term;
  const records = settled ? response.results : [];
  const results = [...pages.map(page => ({ label: page.title, href: page.href, group: 'Page' })), ...records];

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    if (!open || term.length < 2) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      void searchWorkspace(term).then(
        results => { if (!cancelled) setResponse({ term, results }); },
        () => { if (!cancelled) setResponse({ term, results: [], failed: true }); },
      );
    }, 200);
    return () => { cancelled = true; window.clearTimeout(timeout); };
  }, [open, term]);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) {
      setQuery('');
      setResponse(undefined);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button ref={trigger} variant="outline" size="sm" aria-label="Search workspace"
        className="min-w-0 justify-start gap-2 text-muted-foreground sm:w-full sm:max-w-64" />}>
        <Search aria-hidden="true" className="size-4" />
        <span className="hidden min-w-0 flex-1 truncate text-left sm:inline">Search workspace</span>
        <kbd className="hidden text-xs lg:inline">⌘ / Ctrl K</kbd>
      </DialogTrigger>
      <DialogContent initialFocus={input} finalFocus={trigger} className="sm:max-w-lg"
        onKeyDown={event => {
          const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('[data-search-result]')];
          const index = links.indexOf(document.activeElement as HTMLAnchorElement);
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            (event.key === 'ArrowDown' ? links[index + 1] ?? links[0] : links[index - 1] ?? input.current)?.focus();
          } else if (event.key === 'Enter' && document.activeElement === input.current && results[0]) {
            event.preventDefault();
            changeOpen(false);
            router.push(results[0].href);
          }
        }}>
        <DialogTitle>Search workspace</DialogTitle>
        <Input ref={input} aria-label="Search pages and records" placeholder="Search pages and records…" value={query} onChange={event => setQuery(event.target.value)} />
        <div className="max-h-72 overflow-auto" aria-label="Search results">
          {results.map(result => (
            <Link key={result.href} href={result.href} data-search-result
              onClick={() => changeOpen(false)} aria-current={result.href === pathname ? 'page' : undefined}
              className="flex items-center justify-between gap-4 rounded-md px-2 py-2 text-foreground hover:bg-muted focus:bg-muted">
              <span className="truncate">{result.label}</span><span className="text-xs text-muted-foreground">{result.group}</span>
            </Link>
          ))}
          {term.length >= 2 && !settled && <p role="status" className="p-2 text-muted-foreground">Searching…</p>}
          {settled && response.failed && <p role="status" className="p-2 text-muted-foreground">Record search is temporarily unavailable.</p>}
          {settled && !response.failed && !results.length && <p role="status" className="p-2 text-muted-foreground">No results found.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
