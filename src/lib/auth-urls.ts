/** App origin + pathname (no hash) for Clerk redirects on this deployment. */
export function authHashBase(): string {
  if (typeof window === 'undefined') return '/'
  return `${window.location.origin}${window.location.pathname}`
}

/** Clerk hash mount for `<SignIn />` only — omit `signUpUrl` on `ClerkProvider` so `withSignUp` can use the same card. */
export function clerkAuthUrls() {
  const base = authHashBase()
  return {
    signInUrl: `${base}#/sign-in`,
    forceRedirectUrl: base,
  }
}