import { test } from '@japa/runner'
import { randomUUID } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { Browser } from '#tests/helpers/browser'

const email = () => `${randomUUID()}@example.test`
const PASSWORD = 'Test-only password'

const verifiedUser = (address = email()) =>
  User.create({ email: address, password: PASSWORD, verifiedAt: DateTime.now() })

/** Connecte un utilisateur vérifié et renvoie son Browser authentifié. */
async function authed(user: User) {
  const b = new Browser()
  await b.visit('/login')
  await b.visit('/login', { email: user.email, password: PASSWORD })
  return b
}

async function createTenant(browser: Browser, name = 'Atelier Test') {
  const res = await browser.visit('/app/tenants', { name })
  const tenantId = (res.location ?? '').match(/\/app\/([\w-]{36})\/dashboard/)?.[1] ?? ''
  return { res, tenantId }
}

/** Dernier jeton d'invitation en clair, lu dans le mail capturé. */
const inviteToken = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/accept#[\w-]{36}\.([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected invitation email with /invitations/accept#<tenant>.<token>')
  return token
}

async function membershipId(tenantId: string, userId: string) {
  const member = await db
    .from('memberships')
    .where({ tenant_id: tenantId, user_id: userId })
    .firstOrFail()
  return member.id
}
async function invitationId(tenantId: string, address: string) {
  const invite = await db
    .from('invitations')
    .where({ tenant_id: tenantId, email_normalized: address })
    .firstOrFail()
  return invite.id
}
async function activeMembers(tenantId: string) {
  const rows = await db.from('memberships').where({ tenant_id: tenantId, status: 'active' })
  return rows.length
}
async function status(result: ReturnType<Browser['visit']>) {
  const response = await result
  return response.status
}

/** Invite une adresse, crée le compte vérifié et accepte. Renvoie les détails. */
async function onboard(owner: Browser, tenantId: string, fake: ReturnType<typeof mail.fake>) {
  const address = email()
  const invite = await owner.visit(`/app/${tenantId}/invitations`, { email: address })
  const token = inviteToken(fake)
  const user = await verifiedUser(address)
  const browser = await authed(user)
  const accept = await browser.visit('/invitations/accept', { tenantId, token })
  return { address, user, browser, invite, accept, token }
}

test.group('T03 tenancy', (group) => {
  group.each.setup(() => {
    mail.fake()
    return async () => {
      mail.restore()
      await db.from('rate_limits').whereLike('key', '%identity:%').delete()
    }
  })

  test('US03 crée/liste/sélectionne une organisation et isole les accès croisés', async ({
    assert,
  }) => {
    const owner = await authed(await verifiedUser())
    const { res, tenantId } = await createTenant(owner)
    assert.equal(res.status, 302)
    assert.match(res.location!, /\/app\/[\w-]{36}\/dashboard/)
    assert.isNotEmpty(tenantId)
    assert.equal(await status(owner.visit('/app')), 200)
    assert.equal(await status(owner.visit(`/app/${tenantId}/dashboard`)), 200)
    // Membership owner actif créé atomiquement.
    const m = await db.from('memberships').where({ tenant_id: tenantId }).firstOrFail()
    assert.equal(m.role, 'owner')
    assert.equal(m.status, 'active')
    // Sélection d'espace.
    assert.equal(await status(owner.visit(`/app/tenants/${tenantId}/select`, {})), 302)

    // 422 : nom vide, et champ injecté hors whitelist `name`.
    const invalid = await createTenant(owner, '')
    assert.equal(invalid.res.status, 422)
    assert.equal(await status(owner.visit('/app/tenants', { name: 'X', role: 'owner' })), 422)

    // Isolation : un autre owner ne voit pas le tenant A ; userX non plus.
    const stranger = await authed(await verifiedUser())
    const other = await createTenant(stranger)
    assert.equal(await status(owner.visit(`/app/${other.tenantId}/dashboard`)), 404)
    const userX = await authed(await verifiedUser())
    assert.equal(await status(userX.visit(`/app/${tenantId}/dashboard`)), 404)
    // Écriture croisée (owner A vers tenant B) refusée 404 (non-membre).
    assert.equal(
      await status(owner.visit(`/app/${other.tenantId}/invitations`, { email: email() })),
      404
    )
  })

  test('US04 invite, accepte une seule fois, resend/revoke ; NEG-04 refus', async ({ assert }) => {
    const fake = mail.fake()
    const owner = await authed(await verifiedUser())
    const { tenantId } = await createTenant(owner)

    // Invitation + acceptation par le destinataire vérifié correspondant.
    const tech = await onboard(owner, tenantId, fake)
    assert.equal(tech.invite.status, 302)
    assert.equal(tech.accept.status, 302)
    const m = await db
      .from('memberships')
      .where({ tenant_id: tenantId, user_id: tech.user.id })
      .firstOrFail()
    assert.equal(m.role, 'technician')
    assert.equal(m.status, 'active')
    assert.equal(await status(tech.browser.visit(`/app/${tenantId}/dashboard`)), 200)

    // Rejeu du même jeton -> refus (consommé une seule fois).
    const replay = await tech.browser.visit('/invitations/accept', { tenantId, token: tech.token })
    assert.notEqual(replay.status, 302)

    // Owner : resend puis revoke d'une invitation en attente.
    const pendingAddr = email()
    await owner.visit(`/app/${tenantId}/invitations`, { email: pendingAddr })
    const pendingToken = inviteToken(fake)
    const pendingUser = await authed(await verifiedUser(pendingAddr))
    const invId = await invitationId(tenantId, pendingAddr)
    assert.equal(await status(owner.visit(`/app/${tenantId}/invitations/${invId}/resend`, {})), 302)
    const replacedToken = inviteToken(fake)
    assert.notEqual(pendingToken, replacedToken)
    assert.equal(
      await status(pendingUser.visit('/invitations/accept', { tenantId, token: pendingToken })),
      409
    )
    assert.equal(await status(owner.visit(`/app/${tenantId}/invitations/${invId}/revoke`, {})), 302)
    assert.equal(
      await status(pendingUser.visit('/invitations/accept', { tenantId, token: replacedToken })),
      409
    )

    // JSON requests return 401, HTML requests redirect to login.
    const visitor = new Browser()
    await visitor.visit('/login')
    const anon = await visitor.visit(`/app/${tenantId}/invitations`, { email: email() })
    assert.isTrue(anon.status === 401 || anon.location === '/login') // non authentifié, pas un succès
    // technician -> 403 (groupe owner-only) sur invite, members, invitations.
    assert.equal(
      await status(tech.browser.visit(`/app/${tenantId}/invitations`, { email: email() })),
      403
    )
    assert.equal(await status(tech.browser.visit(`/app/${tenantId}/members`)), 403)
    assert.equal(await status(tech.browser.visit(`/app/${tenantId}/invitations`)), 403)
    // rôle injecté hors whitelist `email` -> 422.
    assert.equal(
      await status(owner.visit(`/app/${tenantId}/invitations`, { email: email(), role: 'owner' })),
      422
    )
    // revoke d'une invitation d'un AUTRE tenant -> 404 (non-membre).
    const foreignOwner = await authed(await verifiedUser())
    const foreign = await createTenant(foreignOwner)
    const foreignAddr = email()
    await foreignOwner.visit(`/app/${foreign.tenantId}/invitations`, { email: foreignAddr })
    const foreignInv = await invitationId(foreign.tenantId, foreignAddr)
    assert.equal(
      await status(owner.visit(`/app/${tenantId}/invitations/${foreignInv}/revoke`, {})),
      404
    )

    // accept : mauvais destinataire (autre compte) et compte non vérifié -> refus.
    const inviteeAddr = email()
    await owner.visit(`/app/${tenantId}/invitations`, { email: inviteeAddr })
    const freshToken = inviteToken(fake)
    const wrongUser = await authed(await verifiedUser())
    assert.notEqual(
      await status(wrongUser.visit('/invitations/accept', { tenantId, token: freshToken })),
      302
    )
    const unverified = await User.create({ email: email(), password: PASSWORD })
    const unverifiedB = await authed(unverified)
    const unverifiedAccept = await unverifiedB.visit('/invitations/accept', {
      tenantId,
      token: freshToken,
    })
    assert.isTrue(unverifiedAccept.status === 403 || unverifiedAccept.location === '/verify-email')
  })

  test('US05 rôle, désactivation immédiate et dernier owner protégé', async ({ assert }) => {
    const fake = mail.fake()
    const owner = await authed(await verifiedUser())
    const { tenantId } = await createTenant(owner)
    const tech = await onboard(owner, tenantId, fake)

    // Accès technicien effectif avant désactivation.
    assert.equal(await status(tech.browser.visit(`/app/${tenantId}/dashboard`)), 200)
    // Owner désactive le technicien -> 302 ; accès retiré immédiatement (même session).
    const techMembership = await membershipId(tenantId, tech.user.id)
    assert.equal(
      await status(owner.visit(`/app/${tenantId}/members/${techMembership}/disable`, {})),
      302
    )
    assert.notEqual(await status(tech.browser.visit(`/app/${tenantId}/dashboard`)), 200)

    // Dernier owner actif protégé -> 409.
    const ownerMembership = await db
      .from('memberships')
      .where({ tenant_id: tenantId, role: 'owner', status: 'active' })
      .firstOrFail()

    assert.equal(
      await status(owner.visit(`/app/${tenantId}/members/${ownerMembership.id}/disable`, {})),
      409
    )
    assert.equal(await activeMembers(tenantId), 1)
  })

  test('quota dernière place : concurrence, double-acceptation et membre déjà présent', async ({
    assert,
  }) => {
    const fake = mail.fake()
    // Plan trial = 3 membres actifs (owner inclus) — hypothèse config/product.
    const owner = await authed(await verifiedUser())
    const { tenantId } = await createTenant(owner)
    const first = await onboard(owner, tenantId, fake) // 2 actifs
    assert.equal(first.accept.status, 302)

    // Concurrence « dernière place » : 2 invitations simultanées pour le 3e siège.
    const race = await Promise.all([
      owner.visit(`/app/${tenantId}/invitations`, { email: email() }),
      owner.visit(`/app/${tenantId}/invitations`, { email: email() }),
    ])
    const statuses = race.map((r) => r.status).sort()
    assert.deepEqual(statuses, [302, 409]) // une réserve, une refusée (quota)

    // Remplir la dernière place puis refuser toute invitation supplémentaire.
    const reserved = await db
      .from('invitations')
      .where({ tenant_id: tenantId, status: 'pending' })
      .firstOrFail()
    const winner = await authed(await verifiedUser(reserved.email_normalized))
    const acceptedSeat = await winner.visit('/invitations/accept', {
      tenantId,
      token: inviteToken(fake),
    })
    assert.equal(acceptedSeat.status, 302)
    assert.equal(await activeMembers(tenantId), 3)
    assert.equal(await status(owner.visit(`/app/${tenantId}/invitations`, { email: email() })), 409)

    // Inviter un email déjà membre actif -> refus (unicité tenant/user).
    assert.include(
      [409, 422],
      await status(owner.visit(`/app/${tenantId}/invitations`, { email: first.address }))
    )

    // Double-acceptation concurrente du MÊME jeton -> une seule activation.
    const owner2 = await authed(await verifiedUser())
    const t2 = await createTenant(owner2)
    const addr = email()
    await owner2.visit(`/app/${t2.tenantId}/invitations`, { email: addr })
    const token = inviteToken(fake)
    const invitee = await authed(await verifiedUser(addr))
    const both = await Promise.all([
      invitee.visit('/invitations/accept', { tenantId: t2.tenantId, token }),
      invitee.visit('/invitations/accept', { tenantId: t2.tenantId, token }),
    ])
    const accepted = both.filter((r) => r.status === 302).length
    assert.equal(accepted, 1)
    assert.isTrue(both.some((r) => r.status === 409 || r.status === 422))
    const count = await activeMembers(t2.tenantId)
    assert.equal(count, 2) // owner + 1 seul technicien
  })
})
