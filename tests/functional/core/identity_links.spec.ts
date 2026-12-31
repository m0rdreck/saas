import { test } from '@japa/runner'
import { randomUUID, randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import { sendLink, consumeLink } from '../../../app/core/identity/tokens.js'

const email = () => `${randomUUID()}@example.test`
const PASSWORD = 'Test-only password'

/** Dernier jeton en clair émis, lu depuis le mail capturé (jamais retourné par sendLink). */
const tokenOf = (fake: ReturnType<typeof mail.fake>) => {
  const text = String(fake.messages.sent().at(-1)?.toJSON().message.text)
  const token = text.match(/#([\w-]{43})/)?.[1]
  if (!token) throw new Error('Expected identity email with a link token')
  return token
}

/** Crée un utilisateur fictif et renvoie l'instance rechargée (valeurs DB réelles). */
async function freshUser() {
  const created = await User.create({ email: email(), password: PASSWORD })
  return User.findOrFail(created.id)
}

/** Empreinte des champs sensibles, pour prouver l'absence de mutation sur refus. */
async function sensitiveState(id: string) {
  const u = await User.findOrFail(id)
  return {
    password: u.password,
    sessionVersion: u.sessionVersion,
    verifiedAt: u.verifiedAt?.toMillis() ?? null,
  }
}

async function unusedTokens(userId: string) {
  const tokens = await db.from('auth_tokens').where('user_id', userId).whereNull('used_at')
  return tokens.length
}

test.group('T02 identity token services', (group) => {
  group.each.setup(() => {
    return () => mail.restore()
  })

  test('reset: un jeton expiré est refusé sans muter le compte ni être consommé', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const user = await freshUser()
    assert.isTrue(await sendLink(user, 'reset'))
    const token = tokenOf(fake)
    // Expire le jeton (clock DB) sans toucher au compte.
    await db
      .from('auth_tokens')
      .where('user_id', user.id)
      .update({ expires_at: new Date(0) })

    const before = await sensitiveState(user.id)
    const ok = await consumeLink(token, { purpose: 'reset', password: 'Other test password' })
    assert.isFalse(ok)
    assert.deepEqual(await sensitiveState(user.id), before)
    assert.equal(await unusedTokens(user.id), 1) // non consommé
  })

  test('un jeton falsifié (aucune empreinte en base) est refusé sans effet', async ({ assert }) => {
    const user = await freshUser()
    const before = await sensitiveState(user.id)
    const forged = randomBytes(32).toString('base64url')
    assert.isFalse(await consumeLink(forged, { purpose: 'reset', password: 'Other test password' }))
    assert.isFalse(await consumeLink(forged, { purpose: 'verify', userId: user.id }))
    assert.deepEqual(await sensitiveState(user.id), before)
  })

  test('confusion verify/reset : le purpose fait partie de la correspondance', async ({
    assert,
  }) => {
    const fake = mail.fake()
    // Jeton reset consommé comme verify -> refus.
    const a = await freshUser()
    assert.isTrue(await sendLink(a, 'reset'))
    const resetToken = tokenOf(fake)
    const beforeA = await sensitiveState(a.id)
    assert.isFalse(await consumeLink(resetToken, { purpose: 'verify', userId: a.id }))
    assert.deepEqual(await sensitiveState(a.id), beforeA)
    assert.equal(await unusedTokens(a.id), 1)

    // Jeton verify consommé comme reset -> refus.
    const b = await freshUser()
    assert.isTrue(await sendLink(b, 'verify'))
    const verifyToken = tokenOf(fake)
    const beforeB = await sensitiveState(b.id)
    assert.isFalse(
      await consumeLink(verifyToken, { purpose: 'reset', password: 'Other test password' })
    )
    assert.deepEqual(await sensitiveState(b.id), beforeB)
    assert.equal(await unusedTokens(b.id), 1)
  })

  test('compte désactivé après émission : réémission et consommation refusées', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const user = await freshUser()
    assert.isTrue(await sendLink(user, 'verify'))
    const token = tokenOf(fake)

    // Désactivation postérieure à l'émission.
    user.disabledAt = DateTime.now()
    await user.save()
    const sentBefore = fake.messages.sent().length

    // Réémission refusée, aucun nouvel email.
    assert.isNotTrue(await sendLink(await User.findOrFail(user.id), 'verify'))
    assert.equal(fake.messages.sent().length, sentBefore)

    // Consommation refusée, aucune mutation, jeton non consommé.
    const before = await sensitiveState(user.id)
    assert.isFalse(await consumeLink(token, { purpose: 'verify', userId: user.id }))
    assert.deepEqual(await sensitiveState(user.id), before)
    assert.equal(await unusedTokens(user.id), 1)
  })

  test('un jeton lié à un autre compte est refusé (verify et reset)', async ({ assert }) => {
    const fake = mail.fake()
    const owner = await freshUser()
    const stranger = await freshUser()

    assert.isTrue(await sendLink(owner, 'verify'))
    const verifyToken = tokenOf(fake)
    const ownerBefore = await sensitiveState(owner.id)
    const strangerBefore = await sensitiveState(stranger.id)
    assert.isFalse(await consumeLink(verifyToken, { purpose: 'verify', userId: stranger.id }))

    assert.isTrue(await sendLink(owner, 'reset'))
    const resetToken = tokenOf(fake)
    assert.isFalse(
      await consumeLink(resetToken, {
        purpose: 'reset',
        password: 'Other test password',
        userId: stranger.id,
      })
    )

    assert.deepEqual(await sensitiveState(owner.id), ownerBefore)
    assert.deepEqual(await sensitiveState(stranger.id), strangerBefore)
    assert.equal(await unusedTokens(owner.id), 2) // verify + reset, aucun consommé
  })

  test('verify valide marque verifiedAt une seule fois (pas de rejeu)', async ({ assert }) => {
    const fake = mail.fake()
    const user = await freshUser()
    assert.isTrue(await sendLink(user, 'verify'))
    const token = tokenOf(fake)

    assert.isTrue(await consumeLink(token, { purpose: 'verify', userId: user.id }))
    const after = await sensitiveState(user.id)
    assert.isNotNull(after.verifiedAt)
    assert.equal(after.sessionVersion, 0) // verify ne touche pas sessionVersion
    assert.equal(await unusedTokens(user.id), 0)

    // Rejeu du même jeton -> refusé, aucune re-mutation (horodatage stable).
    assert.isFalse(await consumeLink(token, { purpose: 'verify', userId: user.id }))
    assert.deepEqual(await sensitiveState(user.id), after)
  })

  test('reset valide change le mot de passe, incrémente sessionVersion, puis refuse le rejeu', async ({
    assert,
  }) => {
    const fake = mail.fake()
    const user = await freshUser()
    const oldHash = user.password
    assert.isTrue(await hash.verify(oldHash, PASSWORD))
    assert.isTrue(await sendLink(user, 'reset'))
    const token = tokenOf(fake)

    const next = 'Changed test password'
    assert.isTrue(await consumeLink(token, { purpose: 'reset', password: next }))
    const after = await sensitiveState(user.id)
    assert.equal(after.sessionVersion, 1) // révoque les sessions antérieures
    assert.notEqual(after.password, oldHash)
    assert.isTrue(await hash.verify(after.password, next))
    assert.isFalse(await hash.verify(after.password, PASSWORD))
    assert.equal(await unusedTokens(user.id), 0)

    // Rejeu -> refusé, sessionVersion et mot de passe inchangés.
    assert.isFalse(await consumeLink(token, { purpose: 'reset', password: 'Yet another password' }))
    assert.deepEqual(await sensitiveState(user.id), after)
  })
})
