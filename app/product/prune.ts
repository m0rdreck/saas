import db from '@adonisjs/lucid/services/db'
import drive from '@adonisjs/drive/services/main'
export async function pruneProduct(tenantId: string) {
  let failures = 0
  await db
    .from('share_sessions')
    .where('tenant_id', tenantId)
    .where('expires_at', '<=', new Date())
    .delete()
  const failed = await db
    .from('report_versions')
    .where({ tenant_id: tenantId, status: 'failed' })
    .whereNull('cleaned_at')
    .select('id')
    .limit(100)
  for (const report of failed) {
    try {
      await drive.use().delete(tenantId + '/' + report.id + '.pdf')
      await db
        .from('report_versions')
        .where({ tenant_id: tenantId, id: report.id, status: 'failed' })
        .update({ cleaned_at: new Date() })
    } catch {
      failures++
    }
  }
  return failures
}
