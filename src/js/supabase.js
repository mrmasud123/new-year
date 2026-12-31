import { config } from './config.js';

const TIMEOUT = 20000;

/** Adds one row to a Supabase table. Resolves only when Supabase confirms it. */
export async function insertRow(table, row, options = {}) {
  const { url, publishableKey } = config.supabase;
  if (!url || !publishableKey) {
    throw new Error('Supabase is not connected yet. Add the URL and key in src/js/config.js.');
  }
  const response = await fetch(`${new URL(url).origin}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      'Content-Type': 'application/json',
      // Don't send the row back: visitors aren't allowed to read the tables.
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(TIMEOUT),
    ...options,
  });
  if (response.status !== 201) {
    throw new Error(`Supabase answered with status ${response.status}: ${await response.text()}`);
  }
}
