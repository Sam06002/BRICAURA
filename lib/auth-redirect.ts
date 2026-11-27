export function authRedirectTarget(value: string | null, origin: string): URL {
  const fallback = new URL('/dashboard', origin);
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\\\s]/.test(value)) {
    return fallback;
  }

  const destination = new URL(value, origin);
  return destination.origin === origin ? destination : fallback;
}
