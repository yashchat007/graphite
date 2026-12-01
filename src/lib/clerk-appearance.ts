/** Glass / lavender styling shared by Clerk embedded components. */
export const clerkAppearance = {
  variables: {
    colorBackground: 'rgba(255, 255, 255, 0.72)',
    colorInputBackground: 'rgba(255, 255, 255, 0.88)',
    colorInputText: '#2d2550',
    colorText: '#2d2550',
    colorTextSecondary: 'color-mix(in srgb, #2d2550 78%, #6d5bd0)',
    colorPrimary: '#6d5bd0',
    colorDanger: '#c45c8a',
    borderRadius: '1rem',
    fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
  },
  elements: {
    rootBox: 'w-full !max-w-none mx-0',
    cardBox: 'w-full !max-w-none shadow-none',
    card: 'glass-panel w-full !max-w-none shadow-none border border-lavender/20 backdrop-blur-xl',
    headerTitle: 'text-heading font-semibold',
    headerSubtitle: 'text-muted text-sm',
    socialButtonsBlockButton:
      'border border-lavender/20 bg-white/80 hover:bg-lavender-soft text-body rounded-2xl',
    formButtonPrimary: 'bg-[#6d5bd0] hover:bg-[#5f4fc5] text-white rounded-2xl shadow-none',
    footerActionLink: 'text-[#6d5bd0] hover:text-[#5f4fc5]',
    dividerLine: 'bg-lavender/20',
    dividerText: 'text-muted text-xs',
    formFieldInput:
      'rounded-2xl border border-lavender/20 bg-white/80 text-heading focus:ring-2 focus:ring-lavender/30',
    identityPreviewEditButton: 'text-[#6d5bd0]',
    userButtonPopoverCard: 'glass-panel border border-lavender/20',
    userButtonTrigger:
      'rounded-full border border-lavender/20 bg-white/70 focus:shadow-none focus:ring-2 focus:ring-lavender/30',
  },
} as const