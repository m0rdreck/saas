/**
 * Configuration du socle SaaS (réutilisable, sans logique métier).
 * Valeurs décidées : cahier §2.2, §9.2, §9.3. Les durées sont des hypothèses
 * configurables (à confirmer avant vente), jamais codées en dur dans l'UI.
 *
 * Aucune limite de plan métier ici : voir config/product.ts.
 */

export const saasConfig = {
  brand: {
    name: 'Interventions SAV',
    supportEmail: 'support@example.test',
    defaultTimezone: 'Europe/Paris',
    defaultCurrency: 'EUR',
  },

  /** Durées de vie des secrets (secondes). Secrets hashés, usage unique quand indiqué. */
  tokens: {
    emailVerificationTtl: 60 * 60 * 24, // 24 h
    passwordResetTtl: 60 * 30, // 30 min, usage unique
    invitationTtl: 60 * 60 * 48, // 48 h, usage unique
    shareLinkTtl: 60 * 60 * 24 * 7, // 7 j, révocable
  },

  /** Cycle de vie de l'abonnement (jours). Réf. cahier §9.3, architecture §7. */
  billingLifecycle: {
    graceDays: 7,
    readOnlyDays: 30,
    purgeAfterDays: 60,
    backupExpiryAfterPurgeDays: 30,
  },

  /** Drapeaux de fonctionnalité du socle (repli pilote). Réf. cahier §12. */
  features: {
    brandingLogo: true,
    emailDelivery: true, // sinon : copie du lien seule
    automatedExport: false, // sinon : procédure support
    stripeBilling: false, // P0-C : activer seulement après gate vente
  },
} as const

export type SaasConfig = typeof saasConfig
export default saasConfig
