/**
 * Organisations show as "Coming soon" (Enterprise plan button, footer link,
 * /enterprise without its contact form) until
 * NEXT_PUBLIC_ENABLE_ORGANIZATIONS="true". The code, admin pages and existing
 * organisations keep working. Read at build time in the browser, so rebuild
 * after changing it.
 */
export function organizationsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_ORGANIZATIONS === 'true';
}
