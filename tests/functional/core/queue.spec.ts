import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import QueueProbe from '#tests/helpers/jobs/queue_probe'

test('PostgreSQL worker completes a job and records a permanent failure', async ({ assert }) => {
  const queue = `test-${randomUUID()}`
  const jobs = () => db.from('queue_jobs').where('queue', queue)
  const worker = spawn(process.execPath, ['ace', 'queue:work', '--queue', queue], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'test' },
  })
  const exited = once(worker, 'exit')
  try {
    const ok = await QueueProbe.dispatch({ fail: false }).toQueue(queue)
    const bad = await QueueProbe.dispatch({ fail: true }).toQueue(queue)
    for (let i = 0; i < 150; i++) {
      if (worker.exitCode !== null || worker.signalCode) assert.fail('Worker stopped early')
      const rows = await jobs().whereIn('status', ['completed', 'failed'])
      if (rows.length === 2) {
        assert.equal(rows.find((row) => row.id === ok.jobId)?.status, 'completed')
        const failure = rows.find((row) => row.id === bad.jobId)
        assert.equal(failure?.status, 'failed')
        assert.include(failure.error, 'T01 intentional failure')
        return
      }
      await wait(100)
    }
    assert.fail('Worker did not finalize both jobs within 15s')
  } finally {
    worker.kill('SIGTERM')
    const timer = setTimeout(() => worker.kill('SIGKILL'), 5000)
    try {
      await exited
    } finally {
      clearTimeout(timer)
      await jobs().delete()
    }
  }
})
