/**
 * Configuration PRODUIT (Interventions & SAV) : plans, quotas, marque métier.
 * Réf. cahier §2.2. Les seuils sont vérifiés côté serveur (jamais via le navigateur)
 * et restent des hypothèses à valider avant lancement payant.
 *
 * Ce fichier n'existe QUE dans le dépôt produit (pas dans le starter nu).
 */

const MB = 1024 * 1024
const GB = 1024 * MB

export const productConfig = {
  key: 'field_service',
  headline: 'Du premier appel au rapport d’intervention',
  description:
    'Planifiez les visites de votre équipe, ajoutez les photos sur place et partagez un rapport PDF avec votre client par lien privé.',

  plans: {
    /** Essai sans carte — cahier §2.2 */
    trial: {
      key: 'trial',
      durationDays: 14,
      limits: {
        activeMembers: 3,
        firstPublications: 10, // total sur l'essai
        storageBytes: 500 * MB,
      },
    },

    /** Offre unique de lancement — cahier §2.2 */
    starter: {
      key: 'starter',
      priceCents: 1990, // 19,90 € HT / mois
      currency: 'EUR',
      billingPeriod: 'month' as const,
      limits: {
        activeMembers: 3,
        firstPublicationsPerMonth: 100, // mois civil Europe/Paris
        storageBytes: 2 * GB,
      },
    },
  },

  /** Contraintes fichiers — cahier §9.2 / N-02 */
  files: {
    allowedMime: ['image/jpeg', 'image/png', 'image/webp'] as const,
    maxBytesPerFile: 10 * MB,
    maxPhotosPerReport: 10,
    maxImageDimensionPx: 1600,
    maxInputPixels: 40_000_000,
  },
} as const

export type ProductConfig = typeof productConfig
export default productConfig
