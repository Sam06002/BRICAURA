'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function PasswordRecoveryForm({ mode }: { mode: 'request' | 'reset' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const requesting = mode === 'request';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('credential');
    if (typeof value !== 'string') return;
    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      if (requesting) {
        const callback = new URL('/auth/callback', window.location.origin);
        callback.searchParams.set('next', '/reset-password');
        const { error } = await supabase.auth.resetPasswordForEmail(value.trim(), { redirectTo: callback.href });
        setMessage(error && error.status !== 400 && error.status !== 404
          ? 'Unable to request a reset right now. Try again later.'
          : 'If an account exists for this email, a reset link will arrive shortly.');
      } else {
        const { error } = await supabase.auth.updateUser({ password: value });
        if (error) {
          setMessage('Could not update the password. Request a fresh link or try a different password.');
          return;
        }
        router.replace('/dashboard');
        router.refresh();
      }
    } catch {
      setMessage('The request could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-md px-5 py-16">
      <h1 className="text-2xl font-bold">{requesting ? 'Reset your password' : 'Choose a new password'}</h1>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <div className="space-y-2">
          <Label htmlFor="credential">{requesting ? 'Email address' : 'New password'}</Label>
          <Input id="credential" name="credential" type={requesting ? 'email' : 'password'}
            autoComplete={requesting ? 'email' : 'new-password'} minLength={requesting ? undefined : 8} required />
        </div>
        <Button type="submit" disabled={busy}>{requesting ? 'Send reset link' : 'Update password'}</Button>
        <p role="status" className="text-sm">{message}</p>
      </form>
      <Link className="mt-5 inline-block text-sm underline" href="/login">Back to sign-in</Link>
    </main>
  );
}
