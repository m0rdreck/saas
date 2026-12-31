import { Job, Worker, QueueManager, drivers, Locator, fixedBackoff } from '@adonisjs/queue'
import { Database } from '@adonisjs/lucid/database'
import { KnexQueueSchemaService } from '@boringnode/queue/drivers/knex_adapter'
import { EventEmitter } from 'node:events'
import { fork } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { pino } from 'pino'
const database = process.env.PGDATABASE
assert.match(database, /^spike_t01_[a-f0-9]{16}$/)
const db = new Database(
  {
    connection: 'pg',
    connections: {
      pg: {
        client: 'pg',
        connection: {
          host: '127.0.0.1',
          port: 5433,
          user: 'app',
          database,
          password: process.env.PGPASSWORD,
        },
      },
    },
  },
  pino({ level: 'warn' }),
  new EventEmitter()
)
const k = db.connection().getWriteClient()
const adapter = await drivers.database().resolver({
  container: {
    make: async (name) => {
      assert.equal(name, 'lucid.db')
      return db
    },
  },
})
const config = {
  default: 'pg',
  adapters: { pg: adapter },
  worker: { idleDelay: 50, stalledInterval: 200, stalledThreshold: 1000 },
  retry: { maxRetries: 2, backoff: fixedBackoff(400) },
  defaultJobOptions: { removeOnComplete: false, removeOnFail: false },
}
class Probe extends Job {
  async execute() {
    const { op, tenant } = this.payload
    await k('visits').insert({ op })
    if (!(await k('resources').where({ tenant, id: 1 }).first())) {
      await k('refusals').insert({ op }).onConflict('op').ignore()
      return
    }
    if (op === 'retry') throw Error('temporary error')
    if (process.argv[2] === 'before') await new Promise(() => {})
    await k('effects').insert({ op, tenant }).onConflict(['op', 'tenant']).ignore()
    if (process.argv[2] === 'after') await new Promise(() => {})
  }
}
Locator.register('Probe', Probe)
if (process.argv[2]) {
  await new Worker(config).start(['default'])
  process.exit()
}
const until = async (fn) => {
  for (let i = 0; i < 200; i++) {
    if (await fn()) return
    await wait(60)
  }
  throw Error('timeout ' + fn)
}
let child
function start(mode) {
  child = fork(new URL(import.meta.url), [mode])
}
async function kill() {
  if (child?.pid && child.exitCode === null && !child.signalCode)
    await new Promise((done) => {
      child.once('exit', done)
      child.kill('SIGKILL')
    })
}
try {
  const schema = new KnexQueueSchemaService(k)
  await schema.createJobsTable()
  await schema.createSchedulesTable()
  await k.raw(
    `create table refusals(op text primary key);
     create table resources(tenant text,id integer,primary key(tenant,id));
     insert into resources values ('A',1);
     create table visits(op text, ts timestamptz default clock_timestamp());
     create table effects(op text,tenant text,primary key(op,tenant))`
  )
  await QueueManager.init(config)
  for (const op of ['before', 'after']) {
    await Probe.dispatch({ op, tenant: 'A' })
    start(op)
    await until(() =>
      k(op === 'before' ? 'visits' : 'effects')
        .where({ op })
        .first()
    )
    await kill()
    assert.equal(child.signalCode, 'SIGKILL')
    assert.equal((await k('effects').where({ op })).length, op === 'before' ? 0 : 1)
    start('resume')
    await until(
      async () =>
        (await k('queue_jobs').where({ status: 'completed' })).length === (op === 'before' ? 1 : 2)
    )
    assert.equal((await k('visits').where({ op })).length, 2)
    assert.equal((await k('effects').where({ op })).length, 1)
    console.log(op, 'SIGKILL: 2 visits 1 effect')
    if (op === 'before') await kill()
  }
  await Probe.dispatch({ op: 'retry', tenant: 'A' })
  await Probe.dispatch({ op: 'wrong', tenant: 'B' })
  await until(async () => (await k('queue_jobs').where({ status: 'failed' })).length === 1)
  await until(async () => (await k('queue_jobs').where({ status: 'completed' })).length === 3)
  const rows = await k('visits').where({ op: 'retry' }).orderBy('ts')
  const gaps = rows.slice(1).map((r, i) => r.ts - rows[i].ts)
  assert.equal(rows.length, 3)
  assert(gaps.every((n) => n >= 395))
  assert.equal((await k('refusals').where({ op: 'wrong' })).length, 1)
  assert.equal((await k('visits').where({ op: 'wrong' })).length, 1)
  assert.equal((await k('effects').whereIn('op', ['retry', 'wrong'])).length, 0)
  console.log('Retry intervals (ms)', gaps, 'A/B rejected once')
  await Promise.all(
    Array.from({ length: 60 }, (_, i) => Probe.dispatch({ op: 'batch' + (i % 30), tenant: 'A' }))
  )
  await until(async () => (await k('queue_jobs').where({ status: 'completed' })).length === 63)
  assert.equal((await k('visits').whereLike('op', 'batch%')).length, 60)
  assert.equal((await k('effects').whereLike('op', 'batch%')).length, 30)
  console.log('60 dispatches, 30 effects')
} finally {
  await kill()

  await QueueManager.destroy()
  await db.manager.closeAll()
}
