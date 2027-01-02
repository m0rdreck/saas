export default {
  headline: 'Retrouvez votre équipe',
  description: 'Créez un espace de travail et invitez vos collaborateurs.',
  plans: {
    trial: { key: 'trial', durationDays: 14, limits: { activeMembers: 3 } },
    starter: {
      key: 'starter',
      priceCents: 1990,
      currency: 'EUR',
      billingPeriod: 'month',
      limits: { activeMembers: 3 },
    },
  },
} as const
