import sharp from 'sharp'
import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

type Visit = ReturnType<Browser['visit']>

async function status(result: Visit) {
  const response = await result
  return response.status
}

const email = () => `${randomUUID()}@example.test`
const PASSWORD = 'Test-only password'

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
  const location = res.location ?? ''
  return location.match(/\/app\/([\w-]{36})\/dashboard/)?.[1] ?? ''
}

const inviteToken = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/accept#[\w-]{36}\.([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected invitation email')
  return token
}

/** Active un technician dans `tenantId` via le vrai flux d'invitation owner. */
async function technicianOf(fake: ReturnType<typeof mail.fake>, owner: Browser, tenantId: string) {
  const user = await verifiedUser()
  const member = await authed(user)
  await owner.visit(`/app/${tenantId}/invitations`, { email: user.email })
  await member.visit('/invitations/accept', { tenantId, token: inviteToken(fake) })
  return member
}

/** POST d'un client ; renvoie le statut et l'id extrait de la redirection fiche. */
async function createCustomer(
  browser: Browser,
  tenantId: string,
  data: { name: string; type: 'individual' | 'business' }
) {
  const res = await browser.visit(`/app/${tenantId}/customers`, data)
  const location = res.location ?? ''
  const id = location.match(/\/app\/[\w-]{36}\/customers\/([\w-]{36})/)?.[1] ?? ''
  return { status: res.status, location, id }
}

/** PATCH réel : Browser.visit prend la méthode en 5e argument. */
function patch(browser: Browser, path: string, data: Record<string, unknown>) {
  return browser.visit(path, data, true, {}, 'PATCH')
}

async function customerCount(tenantId: string) {
  const rows = await db.from('customers').where({ tenant_id: tenantId }).count('* as n')
  return Number(rows[0].n)
}

async function customerName(tenantId: string, id: string) {
  const row = await db.from('customers').where({ tenant_id: tenantId, id }).first()
  return row?.name
}

async function customerVersion(tenantId: string, id: string) {
  const row = await db.from('customers').where({ tenant_id: tenantId, id }).first()
  return Number(row?.version)
}

async function customerArchivedAt(tenantId: string, id: string) {
  const row = await db.from('customers').where({ tenant_id: tenantId, id }).first()
  return row?.archived_at ?? null
}

async function tenantVersion(id: string) {
  const row = await db.from('tenants').where({ id }).first()
  return Number(row?.version)
}

test.group('T05 customers & settings isolation', (group) => {
  group.each.setup(() => {
    return async () => {
      mail.restore()
      await db.from('rate_limits').whereLike('key', '%identity:%').delete()
    }
  })

  test('NEG-06 : logo privé, validation, version, FK et retrait', async ({ assert }) => {
    const fake = mail.fake()
    const owner = await authed(await verifiedUser())
    const a = await createTenant(owner)
    const tech = await technicianOf(fake, owner, a)
    const other = await authed(await verifiedUser())
    const b = await createTenant(other)
    const url = '/app/' + a + '/settings'
    const logo = url + '/logo'
    const image = await sharp({ create: { width: 40, height: 30, channels: 3, background: 'red' } })
      .png()
      .toBuffer()
    const upload = (bytes: Uint8Array, type: string, version = 1) => {
      const body = new FormData()
      body.set('name', 'Atelier')
      body.set('version', String(version))
      body.set('logo', new Blob([new Uint8Array(bytes)], { type }), 'logo.png')
      return owner.visit(url, body, true, {}, 'PATCH')
    }
    assert.equal(await status(owner.visit(logo)), 404)
    assert.equal(await status(upload(image, 'image/jpeg')), 422)
    assert.equal(await status(upload(Buffer.from('<svg/>'), 'image/svg+xml')), 422)
    assert.equal(await status(upload(Buffer.from('invalid'), 'image/png')), 422)
    assert.equal(
      await status(patch(owner, url, { name: 'X', version: 1, logo: 'https://example.test/x' })),
      422
    )
    assert.equal(await tenantVersion(a), 1)
    assert.equal(await status(upload(image, 'image/png')), 302)
    const output = await owner.visit(logo)
    assert.equal(output.status, 200)
    assert.equal(output.headers.get('content-type'), 'image/jpeg')
    assert.include(output.headers.get('cache-control'), 'no-store')
    assert.equal(await status(tech.visit(logo)), 403)
    assert.equal(await status(other.visit(logo)), 404)
    assert.equal(await status(upload(image, 'image/png')), 409)
    const row = await db.from('tenants').where('id', a).firstOrFail()
    assert.isString(row.logo_file_id)
    const profile = await owner.visit(url)
    assert.notInclude(profile.body, row.logo_file_id)
    const invalid = await patch(tech, url, { name: 'Pirate', version: 2, removeLogo: 'yes' })
    assert.equal(invalid.status, 403)
    assert.equal(
      await status(
        patch(other, '/app/' + b + '/settings', {
          name: 'X',
          version: 1,
          logo_file_id: row.logo_file_id,
        })
      ),
      404
    )
    await assert.rejects(async () => {
      await db.from('tenants').where('id', b).update({ logo_file_id: row.logo_file_id })
    }, /tenant_logo_fk/)
    const concurrent = await Promise.all([
      upload(image, 'image/png', 2),
      upload(image, 'image/png', 2),
    ])
    assert.sameMembers(
      concurrent.map((r) => r.status),
      [302, 409]
    )
    const current = await db.from('files').where('tenant_id', a)
    assert.lengthOf(current, 1)
    assert.notEqual(current[0].id, row.logo_file_id)
    assert.equal(
      await status(patch(owner, url, { name: 'Atelier', version: 3, removeLogo: 'yes' })),
      302
    )
    assert.equal(await status(owner.visit(logo)), 404)
    const files = await db.from('files').where('tenant_id', a)
    assert.lengthOf(files, 0)
  })

  test('US06/US07 : parcours owner autorisé sur ses clients et paramètres', async ({ assert }) => {
    mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)

    assert.equal(await status(ownerA.visit(`/app/${a}/customers`)), 200)
    assert.equal(await status(ownerA.visit(`/app/${a}/settings`)), 200)

    // Création : redirige (302) vers la fiche du client créé.
    const created = await createCustomer(ownerA, a, { name: 'Dupont', type: 'individual' })
    assert.equal(created.status, 302)
    assert.lengthOf(created.id, 36)
    const fiche = `/app/${a}/customers/${created.id}`
    assert.equal(await status(ownerA.visit(fiche)), 200)

    // Mutations à version attendue : chaque succès incrémente la version.
    assert.equal(
      await status(patch(ownerA, fiche, { name: 'Durand', type: 'business', version: 1 })),
      302
    )
    assert.equal(await customerVersion(a, created.id), 2)

    assert.equal(await status(ownerA.visit(`${fiche}/archive`, { version: 2 })), 302)
    assert.isNotNull(await customerArchivedAt(a, created.id))

    assert.equal(await status(ownerA.visit(`${fiche}/restore`, { version: 3 })), 302)
    assert.isNull(await customerArchivedAt(a, created.id))

    assert.equal(
      await status(patch(ownerA, `/app/${a}/settings`, { name: 'Raison Sociale A', version: 1 })),
      302
    )
    assert.equal(await tenantVersion(a), 2)
  })

  test('NEG-06.01 / NEG-07.01 : technician refusé (403), aucun effet', async ({ assert }) => {
    const fake = mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const techA = await technicianOf(fake, ownerA, a)
    const target = await createCustomer(ownerA, a, { name: 'Client A', type: 'individual' })
    const before = await customerCount(a)
    const fiche = `/app/${a}/customers/${target.id}`

    // Lecture et administration réservées à l'owner.
    assert.equal(await status(techA.visit(`/app/${a}/customers`)), 403)
    assert.equal(await status(techA.visit(`/app/${a}/settings`)), 403)
    assert.equal(await status(techA.visit(fiche)), 403)

    // Mutations refusées.
    assert.equal(
      await status(techA.visit(`/app/${a}/customers`, { name: 'Intrus', type: 'individual' })),
      403
    )
    assert.equal(
      await status(patch(techA, fiche, { name: 'Pirate', type: 'business', version: 1 })),
      403
    )
    assert.equal(await status(techA.visit(`${fiche}/archive`, { version: 1 })), 403)
    assert.equal(await status(techA.visit(`${fiche}/restore`, { version: 1 })), 403)
    assert.equal(
      await status(patch(techA, `/app/${a}/settings`, { name: 'Pirate SA', version: 1 })),
      403
    )

    // Aucun effet DB : ni création, ni renommage, ni archivage, ni bump de version.
    assert.equal(await customerCount(a), before)
    assert.equal(await customerName(a, target.id), 'Client A')
    assert.isNull(await customerArchivedAt(a, target.id))
    assert.equal(await customerVersion(a, target.id), 1)
    assert.equal(await tenantVersion(a), 1)
  })

  test('NEG-03.01 / NEG-07.02 / .07 : isolation A/B, 404 sans effet ni fuite', async ({
    assert,
  }) => {
    mail.fake()
    const ownerA = await authed(await verifiedUser())
    const a = await createTenant(ownerA)
    const ownerB = await authed(await verifiedUser())
    const b = await createTenant(ownerB)

    // Noms identiques en A et B : la liste de A ne doit jamais exposer B.
    const custA = await createCustomer(ownerA, a, { name: 'Homonyme', type: 'individual' })
    const custB = await createCustomer(ownerB, b, { name: 'Homonyme', type: 'individual' })
    await db.from('customers').where({ id: custB.id }).update({ city: 'VilleSecreteB' })

    const list = await ownerA.visit(`/app/${a}/customers`)
    assert.equal(list.status, 200)
    assert.include(list.body, custA.id)
    assert.notInclude(list.body, custB.id)

    // Non-membre d'un tenant : 404 générique (aucun nom ni donnée du tenant).
    assert.equal(await status(ownerB.visit(`/app/${a}/customers`)), 404)
    assert.equal(await status(ownerB.visit(`/app/${a}/settings`)), 404)
    assert.equal(await status(ownerA.visit(`/app/${b}/customers`)), 404)

    // ID valide de B sous un tenant dont A EST membre : 404 (scope contrôleur), aucune fuite.
    const foreign = `/app/${a}/customers/${custB.id}`
    const read = await ownerA.visit(foreign)
    assert.equal(read.status, 404)
    assert.notInclude(read.body, 'VilleSecreteB')
    assert.equal(
      await status(patch(ownerA, foreign, { name: 'Vol', type: 'business', version: 1 })),
      404
    )
    assert.equal(await status(ownerA.visit(`${foreign}/archive`, { version: 1 })), 404)
    assert.equal(await status(ownerA.visit(`${foreign}/restore`, { version: 1 })), 404)

    // B intact : ni mutation ni bump de version.
    assert.equal(await customerName(b, custB.id), 'Homonyme')
    assert.equal(await customerVersion(b, custB.id), 1)
    assert.isNull(await customerArchivedAt(b, custB.id))
  })
})
