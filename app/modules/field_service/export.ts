import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, rm, chmod } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { uuidv7 } from 'uuidv7'
import db from '@adonisjs/lucid/services/db'
import { readPrivate } from '../../core/files/private.js'
import { entitlement } from '../../core/entitlements/access.js'
import { fail } from '../../core/tenancy/access.js'

const fields = {
  customers: [
    'id',
    'name',
    'type',
    'email',
    'phone',
    'address',
    'city',
    'internal_notes',
    'archived_at',
  ],
  tickets: [
    'id',
    'customer_id',
    'reference',
    'subject',
    'description',
    'priority',
    'status',
    'waiting_reason',
    'resolution',
  ],
  interventions: [
    'id',
    'customer_id',
    'ticket_id',
    'reference',
    'title',
    'description',
    'status',
    'equipment_label',
    'address_snapshot',
    'internal_notes',
    'planned_start',
    'planned_end',
    'actual_start',
    'actual_end',
    'close_reason',
  ],
}
function cell(value: unknown) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? '')
  return '"' + (/^[\s\p{Cf}]*[=+@-]/u.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
}
export async function authorizeExport(tenantId: string, id: string) {
  const row = await db
    .from('data_requests as d')
    .join('memberships as m', (j) =>
      j.on('m.tenant_id', 'd.tenant_id').andOn('m.id', 'd.membership_id')
    )
    .join('users as u', 'u.id', 'm.user_id')
    .join('tenants as t', 't.id', 'd.tenant_id')
    .where({
      'd.tenant_id': tenantId,
      'd.id': id,
      'd.kind': 'export',
      'm.status': 'active',
      'm.role': 'owner',
      't.status': 'active',
    })
    .whereNull('d.closed_at')
    .whereNull('u.disabled_at')
    .whereNotNull('u.verified_at')
    .select('d.membership_id')
    .first()
  if (!row) fail(404, 'Demande indisponible.')
  const access = await entitlement(db.connection(), tenantId)
  if (access.state === 'expired') fail(403, 'Accès expiré.')
  return row.membership_id as string
}
export async function prepareExport(tenantId: string, id: string) {
  await authorizeExport(tenantId, id)
  const dir = await mkdtemp(join(tmpdir(), 'sav-export-'))
  const archive = join(dir, 'export.zip')
  const scope = { tenant_id: tenantId }
  try {
    const files = await mkdtemp(join(dir, 'data-'))
    const write = (name: string, bytes: string | Buffer) =>
      writeFile(join(files, name), bytes, { mode: 0o600, flag: 'wx' })
    for (const [table, columns] of Object.entries(fields)) {
      const rows = await db
        .from(table)
        .where(scope)
        .select(...columns)
        .orderBy('id')
      await write(
        table + '.csv',
        '\uFEFF' +
          [columns, ...rows.map((row) => columns.map((c) => row[c]))]
            .map((line) => line.map(cell).join(';'))
            .join('\r\n') +
          '\r\n'
      )
    }
    const reports = await db
      .from('reports')
      .where(scope)
      .select('id', 'intervention_id', 'draft_data', 'current_published_version_id')
    const versions = await db
      .from('report_versions')
      .where({ ...scope, status: 'published' })
      .select(
        'id',
        'report_id',
        'revision',
        'published_at',
        'checksum',
        'pdf_file_id',
        'immutable_snapshot'
      )
    const photos = await db
      .from('report_photos')
      .where(scope)
      .select('report_id', 'file_id', 'kind', 'position', 'caption')
    const publishedPhotos = await db
      .from('report_version_photos')
      .where(scope)
      .select('report_version_id', 'file_id', 'kind', 'position', 'caption')
    await write('reports.json', JSON.stringify({ reports, versions, photos, publishedPhotos }))
    for (const version of versions)
      await write(version.id + '.pdf', await readPrivate(tenantId, version.pdf_file_id))
    for (const file of new Set([...photos, ...publishedPhotos].map((row) => row.file_id)))
      await write(file + '.jpg', await readPrivate(tenantId, file))
    await promisify(execFile)('zip', ['-q', '-r', archive, '.'], { cwd: files })
    await chmod(archive, 0o600)
    await rm(files, { recursive: true })
    const actor = await authorizeExport(tenantId, id)
    await db.table('audit_events').insert({
      id: uuidv7(),
      tenant_id: tenantId,
      actor_membership_id: actor,
      request_id: uuidv7(),
      action: 'privacy.export_prepared_for_owner',
      resource_type: 'data_request',
      resource_id: id,
      outcome: 'success',
    })
    return { archive, actor }
  } catch (error) {
    await rm(dir, { recursive: true, force: true })
    throw error
  }
}
