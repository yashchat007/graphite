/** Resolve sign-in vs sign-up from hash (supports `#/sign-up?redirect_url=...`). */
export function authHashRouteFromLocation(loc: Pick<Location, 'hash'>): 'sign-in' | 'sign-up' {
  const hash = loc.hash.toLowerCase()
  if (hash.includes('sign-up') || hash.includes('/signup')) return 'sign-up'
  return 'sign-in'
}