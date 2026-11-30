'use client';

import { useLayoutEffect, useRef, useState, type FormEvent, type ReactElement, type ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';

interface FormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  trigger?: ReactElement;
  dirty: boolean;
  /** Return a validation or action error to keep the draft open. */
  onSave: (form: HTMLFormElement) => Promise<string | void>;
  /** Create forms reset their draft here, or return to record selection. */
  onAddAnother?: () => void;
  children: ReactNode;
}

export function FormSheet({
  open, onOpenChange, title, description, trigger, dirty, onSave, onAddAnother, children,
}: FormSheetProps) {
  const form = useRef<HTMLFormElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const errorMessage = useRef<HTMLParagraphElement>(null);

  const focusAfterSave = useRef<'first' | 'error' | null>(null);

  function firstField() {
    return form.current?.querySelector<HTMLElement>('input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), [role="combobox"]:not(:disabled)');
  }

  useLayoutEffect(() => {
    if (pending || !focusAfterSave.current) return;
    const target = focusAfterSave.current === 'error' ? errorMessage.current : firstField();
    target?.focus();
    focusAfterSave.current = null;
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const addAnother = submitter instanceof HTMLButtonElement && submitter.value === 'another';
    saving.current = true;
    setPending(true);
    setError('');
    try {
      const message = await onSave(event.currentTarget);
      if (message) {
        setError(message);
        focusAfterSave.current = 'error';
      } else if (addAnother && onAddAnother) {
        onAddAnother();
        focusAfterSave.current = 'first';
      } else {
        onOpenChange(false);
      }
    } catch {
      setError('Could not save your changes. Try again.');
      focusAfterSave.current = 'error';
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next, details) => {
      if (!next && (saving.current || (dirty && !window.confirm('Discard unsaved changes?')))) {
        details.cancel();
        return;
      }
      setError('');
      onOpenChange(next);
    }}>
      {trigger && <SheetTrigger render={trigger} />}
      <SheetContent side="responsive" showCloseButton={false} initialFocus={() => firstField()}
        className="gap-0 overflow-hidden shadow-none motion-reduce:transition-none"
        onKeyDown={event => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
            event.preventDefault();
            if (!saving.current && !event.repeat) form.current?.requestSubmit(saveButton.current ?? undefined);
          }
        }}>
        <SheetHeader className="sticky top-0 flex-row items-center justify-between gap-3 border-b bg-popover px-6">
          <SheetTitle>{title}</SheetTitle>
          <SheetClose render={<Button type="button" size="icon" variant="ghost" aria-label="Close" disabled={pending} />}>
            <XIcon aria-hidden="true" />
          </SheetClose>
        </SheetHeader>
        <form ref={form} onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-6">
            <SheetDescription>{description}</SheetDescription>
            {error && <p ref={errorMessage} tabIndex={-1} role="alert" className="rounded-md border bg-muted p-3">{error}</p>}
            <fieldset disabled={pending} className="min-w-0 space-y-6 [&_label]:text-[13px] [&_label]:whitespace-nowrap [&_[data-slot=select-trigger]]:w-full">
              {children}
            </fieldset>
          </div>
          <SheetFooter className="sticky bottom-0 flex-row flex-wrap justify-end border-t bg-popover px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SheetClose render={<Button type="button" variant="outline" disabled={pending} />}>Cancel</SheetClose>
            <Button ref={saveButton} type="submit" disabled={pending}>Save</Button>
            {onAddAnother && <Button type="submit" value="another" variant="outline" disabled={pending}>Save &amp; add another</Button>}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
