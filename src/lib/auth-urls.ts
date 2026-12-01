/** App origin + pathname (no hash) for Clerk redirects on this deployment. */
export function authHashBase(): string {
  if (typeof window === 'undefined') return '/'
  return `${window.location.origin}${window.location.pathname}`
}

/** Single hash entry for Clerk (`@clerk/react` hash mode mounts SignIn at `signInUrl`). */
export function clerkAuthUrls() {
  const base = authHashBase()
  const authEntry = `${base}#/sign-in`
  return {
    signInUrl: authEntry,
    /** Same as signInUrl so footer "Sign up" stays on the mounted SignIn card (no `#/sign-up` page). */
    signUpUrl: authEntry,
    forceRedirectUrl: base,
  }
}

/** Clerk sign-up mode lives as a hash child of the sign-in mount (not a separate route). */
export function clerkSignUpHashLocation(): string {
  return `${authHashBase()}#/sign-in/sign-up`
}