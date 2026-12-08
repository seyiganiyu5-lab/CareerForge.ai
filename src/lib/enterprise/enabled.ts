/**
 * Organisations (Contact sales, /enterprise, the Enterprise plan card) are
 * hidden until NEXT_PUBLIC_ENABLE_ORGANIZATIONS="true". The code, admin pages
 * and existing organisations keep working. Read at build time in the browser,
 * so rebuild after changing it.
 */
export function organizationsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_ORGANIZATIONS === 'true';
}
