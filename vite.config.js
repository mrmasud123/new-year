import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Link previews (WhatsApp, Messenger...) need absolute URLs.
// Netlify provides the site address as URL at build time.
const siteUrl = (process.env.URL || '').replace(/\/$/, '');

// Vite refuses unknown hostnames; this lets Cloudflare quick tunnels through.
const allowedHosts = ['.trycloudflare.com'];

/** Stop before a private Supabase key can ever reach the public website. */
function rejectSecretKeys(code, id) {
  if (!id.split('?')[0].endsWith('/src/js/config.js')) return;
  if (/postgres(ql)?:\/\//.test(code)) {
    throw new Error('src/js/config.js contains a database connection string, which includes your password. Use the Project URL (https://....supabase.co) instead.');
  }
  const legacyKeys = code.match(/eyJ[\w-]+\.eyJ[\w-]+/g) ?? [];
  const isServiceRole = legacyKeys.some((key) => (
    Buffer.from(key.split('.')[1], 'base64url').toString().includes('service_role')
  ));
  if (isServiceRole || /sb_secret_\w/.test(code)) {
    throw new Error('src/js/config.js contains a SECRET Supabase key. Use the publishable (or anon) key instead.');
  }
}

export default defineConfig({
  server: { allowedHosts },
  preview: { allowedHosts },
  plugins: [
    tailwindcss(),
    { name: 'reject-secret-keys', enforce: 'pre', transform: rejectSecretKeys },
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    },
  ],
});
