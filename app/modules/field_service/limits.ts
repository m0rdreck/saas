import { DateTime } from 'luxon'
import product from '#config/product'
import { fail } from '../../core/tenancy/access.js'
export function publicationLimit(key: string, now: DateTime = DateTime.now()) {
  if (!now.isValid) fail(422, 'Date invalide.')
  if (key === 'trial')
    return { period: 'trial', limit: product.plans.trial.limits.firstPublications }
  if (key === 'starter')
    return {
      period: now.setZone('Europe/Paris').toFormat('yyyy-MM'),
      limit: product.plans.starter.limits.firstPublicationsPerMonth,
    }
  fail(403, 'Offre inconnue.')
}
