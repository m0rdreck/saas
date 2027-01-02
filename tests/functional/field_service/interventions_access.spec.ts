import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

async function statusOf(result: Promise<{ status: number }>) {
  const response = await result
  return response.status
}

const email = () => `${randomUUID()}@example.test`
const PASSWORD = 'Test-only password'
const SECRET_NOTES = 'NOTES-INTERNES-SECRETES-A'

const verifiedUser = (address = email()) =>
  User.create({ email: address, password: PASSWORD, verifiedAt: DateTime.now() })

async function authed(user: User) {
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', { email: user.email, password: PASSWORD })
  return b
}

async function createTenant(browser: Browser) {
  const res = await browser.visit('/app/tenants', { name: 'Atelier' })
  return (res.location ?? '').match(/\/app\/([\w-]{36})\/dashboard/)?.[1] ?? ''
}

function patch(browser: Browser, path: string, data: Record<string, unknown>) {
  return browser.visit(path, data, true, {}, 'PATCH')
}

const inviteToken = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/accept#[\w-]{36}\.([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected invitation email')
  return token
}

async function membershipId(tenantId: string, userId: string) {
  const row = await db
    .from('memberships')
    .where({ tenant_id: tenantId, user_id: userId, status: 'active' })
    .firstOrFail()
  return row.id as string
}

/** Active un technician dans `tenantId` via le vrai flux d'invitation owner. */
async function technician(fake: ReturnType<typeof mail.fake>, owner: Browser, tenantId: string) {
  const user = await verifiedUser()
  const browser = await authed(user)
  await owner.visit(`/app/${tenantId}/invitations`, { email: user.email })
  await browser.visit('/invitations/accept', { tenantId, token: inviteToken(fake) })
  return { browser, id: await membershipId(tenantId, user.id) }
}

async function createCustomer(owner: Browser, tenantId: string) {
  const res = await owner.visit(`/app/${tenantId}/customers`, {
    name: 'Client',
    type: 'individual',
  })
  return (res.location ?? '').split('/').at(-1)!
}

async function createTicket(owner: Browser, tenantId: string, customerId: string) {
  const res = await owner.visit(`/app/${tenantId}/tickets`, {
    customerId,
    subject: 'SAV',
    description: 'Panne',
    priority: 'normal',
  })
  return (res.location ?? '').split('/').at(-1)!
}

async function createIntervention(owner: Browser, tenantId: string, data: Record<string, unknown>) {
  const res = await owner.visit(`/app/${tenantId}/interventions`, data)
  const id = (res.location ?? '').match(/\/interventions\/([\w-]{36})/)?.[1] ?? ''
  return { status: res.status, location: res.location, id }
}

const intervention = (tenantId: string, id: string) =>
  db.from('interventions').where({ tenant_id: tenantId, id }).first()

async function interventionCount(tenantId: string) {
  const rows = await db.from('interventions').where({ tenant_id: tenantId }).count('* as n')
  return Number(rows[0].n)
}

test.group('T08 interventions access & assignment', (group) => {
  group.each.setup(() => {
    return async () => {
      mail.restore()
      await db.from('rate_limits').whereLike('key', '%identity:%').delete()
    }
  })

  test('NEG-12.01 : technicien affecté exécute sans notes internes ; autre technicien et hors organisation 404, aucun horodatage', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const techA1 = await technician(fake, ownerA, a)
    const techA2 = await technician(fake, ownerA, a)
    const ownerB = await authed(await verifiedUser())
    const b = await createTenant(ownerB)
    const techB = await technician(fake, ownerB, b)

    const customerId = await createCustomer(ownerA, a)
    const created = await createIntervention(ownerA, a, {
      title: 'Réparer',
      customerId,
      internal_notes: SECRET_NOTES,
    })
    assert.equal(created.status, 302)
    const path = `/app/${a}/interventions/${created.id}`

    // Owner planifie et affecte techA1 : draft -> planned (v2), aucun horodatage réel.
    assert.equal(
      await statusOf(
        patch(ownerA, path, {
          version: 1,
          assigneeId: techA1.id,
          plannedStart: '2027-01-02T09:00',
          plannedEnd: '2027-01-02T10:00',
        })
      ),
      302
    )

    // Autre technicien du même tenant, non affecté : invisible (404), aucune exécution.
    assert.equal(await statusOf(techA2.browser.visit(path)), 404)
    assert.equal(
      await statusOf(
        patch(techA2.browser, `${path}/status`, { status: 'in_progress', version: 2 })
      ),
      404
    )

    // Technicien hors organisation : 404 générique au middleware.
    assert.equal(await statusOf(techB.browser.visit(path)), 404)
    assert.equal(
      await statusOf(patch(techB.browser, `${path}/status`, { status: 'in_progress', version: 2 })),
      404
    )

    // Aucun effet des refus : toujours planned v2, début non horodaté.
    let row = await intervention(a, created.id)
    assert.equal(row.status, 'planned')
    assert.equal(Number(row.version), 2)
    assert.isNull(row.actual_start)

    // Technicien affecté : lecture 200, DTO sans notes internes.
    const read = await techA1.browser.visit(path)
    assert.equal(read.status, 200)
    assert.notInclude(read.body, SECRET_NOTES)
    assert.notInclude(read.body, 'internal_notes')

    // Exécution autorisée : démarrage puis clôture, horodatage serveur cohérent.
    assert.equal(
      await statusOf(
        patch(techA1.browser, `${path}/status`, { status: 'in_progress', version: 2 })
      ),
      302
    )
    assert.equal(
      await statusOf(patch(techA1.browser, `${path}/status`, { status: 'completed', version: 3 })),
      302
    )
    row = await intervention(a, created.id)
    assert.equal(row.status, 'completed')
    assert.isNotNull(row.actual_start)
    assert.isNotNull(row.actual_end)
    assert.isTrue(row.actual_end >= row.actual_start)
  })

  test('NEG-10.01 : création et planification par technicien refusées (403), aucun effet', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const techA1 = await technician(fake, ownerA, a)
    const customerId = await createCustomer(ownerA, a)

    // Tâche planifiée et affectée à techA1.
    const assigned = await createIntervention(ownerA, a, { title: 'Tâche affectée', customerId })
    const assignedPath = `/app/${a}/interventions/${assigned.id}`
    assert.equal(
      await statusOf(
        patch(ownerA, assignedPath, {
          version: 1,
          assigneeId: techA1.id,
          plannedStart: '2027-01-05T08:00',
          plannedEnd: '2027-01-05T09:00',
        })
      ),
      302
    )
    // Tâche A2 non affectée.
    const a2 = await createIntervention(ownerA, a, { title: 'Tâche A2', customerId })
    const a2Path = `/app/${a}/interventions/${a2.id}`
    const before = await interventionCount(a)

    // Création interdite au technicien (route owner).
    assert.equal(
      await statusOf(
        techA1.browser.visit(`/app/${a}/interventions`, { title: 'Pirate', customerId })
      ),
      403
    )
    // Modifier créneau/assignee de sa propre tâche : interdit.
    assert.equal(
      await statusOf(
        patch(techA1.browser, assignedPath, {
          version: 2,
          assigneeId: techA1.id,
          plannedStart: '2027-01-06T08:00',
          plannedEnd: '2027-01-06T09:00',
        })
      ),
      403
    )
    // Modifier le client : interdit.
    assert.equal(
      await statusOf(patch(techA1.browser, assignedPath, { version: 2, customerId })),
      403
    )
    // S'affecter la tâche A2 : interdit.
    assert.equal(
      await statusOf(patch(techA1.browser, a2Path, { version: 1, assigneeId: techA1.id })),
      403
    )

    // Aucun effet : pas de création, affectation et états inchangés.
    assert.equal(await interventionCount(a), before)
    const assignedRow = await intervention(a, assigned.id)
    assert.equal(Number(assignedRow.version), 2)
    assert.equal(assignedRow.status, 'planned')
    assert.equal(assignedRow.assignee_membership_id, techA1.id)
    const a2Row = await intervention(a, a2.id)
    assert.equal(Number(a2Row.version), 1)
    assert.equal(a2Row.status, 'draft')
    assert.isNull(a2Row.assignee_membership_id)
  })

  test('NEG-10.02 : client B et assignee B refusés (404), aucune écriture', async ({ assert }) => {
    mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const ownerBUser = await verifiedUser()
    const ownerB = await authed(ownerBUser)
    const b = await createTenant(ownerB)
    const customerB = await createCustomer(ownerB, b)
    const ownerBMembership = await membershipId(b, ownerBUser.id)

    // customerId valide mais hors tenant A : 404, aucune intervention créée.
    assert.equal(
      await statusOf(createIntervention(ownerA, a, { title: 'Vol', customerId: customerB })),
      404
    )
    assert.equal(await interventionCount(a), 0)

    // Intervention légitime A, puis affectation d'un membership de B : 404, aucune écriture.
    const customerA = await createCustomer(ownerA, a)
    const created = await createIntervention(ownerA, a, {
      title: 'Légitime',
      customerId: customerA,
    })
    assert.equal(created.status, 302)
    const path = `/app/${a}/interventions/${created.id}`
    assert.equal(
      await statusOf(
        patch(ownerA, path, {
          version: 1,
          assigneeId: ownerBMembership,
          plannedStart: '2027-01-03T08:00',
          plannedEnd: '2027-01-03T09:00',
        })
      ),
      404
    )
    const row = await intervention(a, created.id)
    assert.equal(Number(row.version), 1)
    assert.equal(row.status, 'draft')
    assert.isNull(row.assignee_membership_id)
  })

  test("NEG-10.03 : ticket d'un autre client du même tenant refusé (422), aucune écriture", async ({
    assert,
  }) => {
    mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const customer1 = await createCustomer(ownerA, a)
    const customer2 = await createCustomer(ownerA, a)
    const ticket1 = await createTicket(ownerA, a, customer1)

    // Contrainte composite client/ticket : ticket de customer1 sous customer2 -> 422.
    const res = await createIntervention(ownerA, a, {
      title: 'Incohérente',
      customerId: customer2,
      ticketId: ticket1,
    })
    assert.equal(res.status, 422)
    assert.equal(await interventionCount(a), 0)
  })
})
