import { createServer, type Socket } from 'node:net'
import { createInterface } from 'node:readline'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import db from '@adonisjs/lucid/services/db'
import Dispatch from '../../../app/jobs/dispatch.js'
import type { Event } from '../../../app/core/jobs/outbox.js'

// A loopback-only SMTP sink. Never store the body, even when a test fails.
export async function exerciseSmtp(rejected: Event, interrupted: Event, transient: Event) {
  let attempts = 0
  let accepted = 0
  const pending = Promise.withResolvers<Socket>()
  const sockets = new Set<Socket>()
  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    socket.on('error', () => socket.destroy())
    let body = false
    let later = false
    const lines = createInterface({ input: socket, crlfDelay: Infinity })
    lines.on('line', (line) => {
      if (body) {
        if (line === '.') {
          body = false
          if (later) socket.write('250 accepted\r\n')
          else pending.resolve(socket)
        }
        return
      }
      if (line.startsWith('RCPT TO:') && line.includes('later@example.test')) {
        later = true
        attempts++
        socket.write(attempts === 1 ? '451 retry later\r\n' : '250 recipient ok\r\n')
      } else if (line.startsWith('RCPT TO:') && !line.includes('reader@example.test'))
        socket.write('550 recipient refused\r\n')
      else if (line === 'DATA') {
        body = true
        socket.write('354 send data\r\n')
      } else if (line === 'QUIT') socket.end('221 bye\r\n')
      else socket.write('250 localhost\r\n')
    })
    socket.write('220 localhost\r\n')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const queue = 'smtp-' + randomUUID()
  const worker = spawn(process.execPath, ['ace', 'queue:work', '--queue', queue], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(address.port),
      SMTP_FROM: 'sender@example.test',
    },
    stdio: 'ignore',
  })
  const exited = once(worker, 'exit')
  try {
    for (const [job, status] of [
      [rejected, 'failed'],
      [transient, 'sent'],
    ] as const) {
      await Dispatch.dispatch(job).toQueue(queue)
      for (let i = 0; i < 150; i++) {
        const row = await db
          .from('report_deliveries')
          .where({ tenant_id: job.tenantId, id: job.resourceId })
          .firstOrFail()
        if (row.status === status) break
        assert.ok(i < 149, 'SMTP outcome not recorded: ' + row.status)
        await wait(75)
      }
    }
    assert.equal(attempts, 2)
    await Dispatch.dispatch(interrupted).toQueue(queue)
    const socket = await Promise.race([pending.promise, wait(6000, null, { ref: false })])
    assert.ok(socket, 'No message reached the local SMTP sink')
    await db.transaction(async (trx) => {
      const row = await trx
        .from('report_deliveries')
        .where({ tenant_id: interrupted.tenantId, id: interrupted.resourceId })
        .forUpdate()
        .firstOrFail()
      assert.equal(row.status, 'sending')
      socket.write('250 accepted\r\n')
      accepted++
      // Wait for the worker to try finalization while the row is locked.
      for (let i = 0; i < 100; i++) {
        const blocked = await trx.rawQuery(
          'select exists(select 1 from pg_stat_activity where datname=current_database() and pg_backend_pid()=any(pg_blocking_pids(pid))) as waiting'
        )
        if (blocked.rows[0].waiting) break
        assert.ok(i < 99, 'Worker did not attempt finalization')
        await wait(25)
      }
      worker.kill('SIGKILL')
      await exited
    })
    assert.equal(accepted, 1)
  } finally {
    if (worker.exitCode === null && worker.signalCode === null) worker.kill('SIGKILL')
    await exited
    for (const socket of sockets) socket.destroy()
    server.close()
    await db.from('queue_jobs').where('queue', queue).delete()
  }
}
