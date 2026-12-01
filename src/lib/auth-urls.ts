/** App origin + pathname (no hash) for Clerk redirects on this deployment. */
export function authHashBase(): string {
  if (typeof window === 'undefined') return '/'
  return `${window.location.origin}${window.location.pathname}`
}

export function clerkAuthUrls() {
  const base = authHashBase()
  return {
    signInUrl: `${base}#/sign-in`,
    signUpUrl: `${base}#/sign-up`,
    forceRedirectUrl: base,
  }
}