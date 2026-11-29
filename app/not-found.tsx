import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="p-page">
      <h1 className="sr-only">Page not found</h1>
      <p className="text-muted-foreground">Page not found. <Link href="/" className="underline">Go home</Link></p>
    </main>
  );
}
