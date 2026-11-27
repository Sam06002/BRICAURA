export function databaseActionError(
  operation: string,
  error: { code: string },
  messages: Record<string, string> = {},
) {
  console.error('database_write_failed', { operation, code: error.code });
  return { error: messages[error.code] ?? 'The change could not be saved. Please try again.' };
}
