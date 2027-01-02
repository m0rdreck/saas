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

const { trial, starter } = productConfig.plans
const price = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: starter.currency,
}).format(starter.priceCents / 100)

export const publicInfo = [
  {
    title: 'Tarifs',
    paragraphs: [
      `Pilote privé gratuit. L’essai de ${trial.durationDays} jours inclut ${trial.limits.activeMembers} membres actifs, ${trial.limits.firstPublications} premières publications de rapports au total et ${trial.limits.storageBytes / MB} Mo de stockage.`,
      `Offre envisagée à ${price} HT par mois pour ${starter.limits.activeMembers} membres actifs, ${starter.limits.firstPublicationsPerMonth} premières publications par mois civil et ${starter.limits.storageBytes / GB} Go de stockage. Aucune souscription payante pendant le pilote.`,
    ],
  },
  {
    title: 'Mentions légales',
    paragraphs: [
      'Version de test réservée aux participants du pilote. Les coordonnées de l’éditeur, du responsable de publication et de l’hébergeur restent à confirmer avant ouverture au public.',
      'Les rapports décrivent les interventions réalisées. Ils ne constituent ni une attestation réglementaire ni une signature à valeur probante.',
    ],
  },
  {
    title: 'Confidentialité',
    paragraphs: [
      'Utilisez uniquement des données fictives, y compris pour les comptes, les contacts et les photos. Ne saisissez aucune information sensible.',
      'Les cookies servent à sécuriser la session et les formulaires. Toute personne disposant d’un lien de partage valide peut lire le rapport associé. Révoquez le lien en cas d’erreur.',
      'Pour un export ou un effacement, contactez l’organisateur du pilote. La politique définitive précisera le responsable du traitement, les bases légales, les prestataires, les durées de conservation et les modalités d’exercice des droits.',
    ],
  },
]
