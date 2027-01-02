import { randomBytes, createHash } from 'node:crypto'
import { uuidv7 } from 'uuidv7'
import type { TransactionClientContract as Tx } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import saas from '#config/saas'
import { entitlement } from '../../../core/entitlements/access.js'
import { fail } from '../../../core/tenancy/access.js'
export const secret = () => randomBytes(32).toString('base64url')
export const digest = (token: string) => createHash('sha256').update(token).digest('hex')
export function unavailable(): never {
  return fail(404, 'Lien indisponible.')
}
export async function issue(trx: Tx, tenantId: string, memberId: string, versionId: string) {
  const token = secret()
  const id = uuidv7()
  const expiresAt = new Date(Date.now() + saas.tokens.shareLinkTtl * 1000)
  await trx.table('share_links').insert({
    id,
    tenant_id: tenantId,
    report_version_id: versionId,
    created_by_membership_id: memberId,
    token_hash: digest(token),
    expires_at: expiresAt,
  })
  const url = new URL('/share', env.get('APP_URL'))
  url.hash = tenantId + '.' + token
  return { id, url: url.href, expiresAt }
}
export async function resolveShare(value: unknown, session: boolean) {
  if (
    typeof value !== 'string' ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.[\w-]{43}$/.test(value)
  )
    unavailable()
  const [tenantId, token] = value.split('.')
  const query = db
    .from('share_links as s')
    .join('report_versions as v', (j) =>
      j.on('v.id', 's.report_version_id').andOn('v.tenant_id', 's.tenant_id')
    )
    .join('reports as r', (j) =>
      j
        .on('r.id', 'v.report_id')
        .andOn('r.tenant_id', 's.tenant_id')
        .andOn('r.current_published_version_id', 'v.id')
    )
    .join('tenants as t', 't.id', 's.tenant_id')
    .where('s.tenant_id', tenantId)
    .where('v.status', 'published')
    .where('t.status', 'active')
    .whereNull('s.revoked_at')
    .whereRaw('s.expires_at > clock_timestamp()')
  if (session)
    query
      .join('share_sessions as c', (j) =>
        j.on('c.share_link_id', 's.id').andOn('c.tenant_id', 's.tenant_id')
      )
      .where('c.token_hash', digest(token))
      .whereRaw('c.expires_at > clock_timestamp()')
  else query.where('s.token_hash', digest(token))
  const row = await query.select('s.id', 'v.pdf_file_id').first()
  if (!row) unavailable()
  const access = await entitlement(db.connection(), tenantId)
  if (access.state === 'expired') unavailable()
  return { tenantId, id: row.id as string, fileId: row.pdf_file_id as string }
}
