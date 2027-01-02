export default {
  headline: 'Retrouvez votre équipe',
  description: 'Créez un espace de travail et invitez vos collaborateurs.',
  files: {
    allowedMime: ['image/jpeg', 'image/png', 'image/webp'],
    maxBytesPerFile: 10 * 1024 * 1024,
    maxImageDimensionPx: 1600,
    maxInputPixels: 40_000_000,
  },
  plans: {
    trial: {
      key: 'trial',
      durationDays: 14,
      limits: { activeMembers: 3, storageBytes: 500 * 1024 * 1024 },
    },
    starter: {
      key: 'starter',
      priceCents: 1990,
      currency: 'EUR',
      billingPeriod: 'month',
      limits: { activeMembers: 3, storageBytes: 500 * 1024 * 1024 },
    },
  },
} as const
export const publicInfo = []
