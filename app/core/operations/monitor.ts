import { statfs } from 'node:fs/promises'
import db from '@adonisjs/lucid/services/db'

export function diskLow({ blocks, bavail }: { blocks: number; bavail: number }) {
  return blocks <= 0 || bavail / blocks < 0.1
}

export async function alerts(baseUrl: string) {
  const issues: string[] = []
  try {
    const result = await fetch(new URL('/health', baseUrl), {
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    })
    const body = await result.json()
    if (!result.ok || !body || typeof body !== 'object' || !('ok' in body) || body.ok !== true)
      issues.push('http')
  } catch {
    issues.push('http')
  }
  try {
    const fs = await statfs(process.cwd())
    if (diskLow(fs)) issues.push('disk')
  } catch {
    issues.push('disk')
  }
  try {
    const { rows } = await db.rawQuery(
      `
 SELECT
 EXISTS(SELECT 1 FROM outbox_events WHERE status IN ('pending','dispatched') AND created_at<now()-interval '10 minutes') AS backlog,
 EXISTS(SELECT 1 FROM outbox_events WHERE status='failed' AND created_at>now()-interval '24 hours') AS outbox,
 EXISTS(SELECT 1 FROM queue_jobs WHERE status='failed' AND finished_at>?) AS worker,
 EXISTS(SELECT 1 FROM webhook_events WHERE status='failed' AND received_at>now()-interval '24 hours') AS billing
 `,
      [Date.now() - 86400000]
    )
    for (const [key, value] of Object.entries(rows[0])) if (value) issues.push(key)
  } catch {
    issues.push('database')
  }
  return issues
}
