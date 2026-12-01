/** Hash path only (before `?`), e.g. `#/sign-in?redirect_url=...` → `/sign-in`. */
export function authHashPath(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  const pathPart = raw.split('?')[0] ?? ''
  return pathPart.toLowerCase()
}

/** Resolve sign-in vs sign-up from hash path (ignores query values such as encoded redirect_url). */
export function authHashRouteFromLocation(loc: Pick<Location, 'hash'>): 'sign-in' | 'sign-up' {
  const path = authHashPath(loc.hash)
  if (path === '/sign-up' || path === '/signup' || path.startsWith('/sign-up/')) return 'sign-up'
  if (path === '/sign-in/sign-up' || path.startsWith('/sign-in/sign-up/')) return 'sign-up'
  return 'sign-in'
}