import { createHash, randomBytes } from 'node:crypto'
import { uuidv7 } from 'uuidv7'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import mail from '@adonisjs/mail/services/main'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import saas from '#config/saas'
import User from '#models/user'

type Purpose = 'verify' | 'reset'
const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export async function sendLink(user: User, purpose: Purpose) {
  const verify = purpose === 'verify'
  const ttl = verify ? saas.tokens.emailVerificationTtl : saas.tokens.passwordResetTtl
  const token = randomBytes(32).toString('base64url')
  const link = new URL(verify ? '/verify-email' : '/reset-password', env.get('APP_URL'))
  link.hash = token
  const issued = await db.transaction(async (trx) => {
    const current = await User.query({ client: trx }).where('id', user.id).forUpdate().first()
    if (
      !current ||
      current.disabledAt ||
      current.email !== user.email ||
      current.sessionVersion !== user.sessionVersion ||
      (verify && current.verifiedAt)
    )
      return false
    const values = {
      token_hash: digest(token),
      expires_at: new Date(Date.now() + ttl * 1000),
      used_at: null,
    }
    await trx
      .table('auth_tokens')
      .insert({ id: uuidv7(), user_id: user.id, purpose, ...values })
      .onConflict(['user_id', 'purpose'])
      .merge(values)
    return true
  })
  if (!issued) return
  const title = verify ? 'Confirmez votre adresse email' : 'Réinitialisez votre mot de passe'
  try {
    await mail.send((message) => {
      message
        .to(user.email)
        .subject(title)
        .text(
          `${title} dans les ${ttl / 60} prochaines minutes.\n\n${link.href}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.`
        )
    })
  } catch {
    // SMTP errors can contain the message body or recipient.
    logger.error({ purpose }, 'Identity email delivery failed')
    return false
  }
  return true
}

export async function consumeLink(
  token: string,
  action:
    { purpose: 'verify'; userId: string } | { purpose: 'reset'; password: string; userId?: string }
) {
  const match = { token_hash: digest(token), purpose: action.purpose }
  return db.transaction(async (trx) => {
    const row = await trx.from('auth_tokens').where(match).select('user_id').first()
    if (!row || (action.userId && row.user_id !== action.userId)) return false
    // Same lock order for issue, resend and use. Re-check the hash after waiting.
    const user = await User.query({ client: trx }).where('id', row.user_id).forUpdate().first()
    if (!user || user.disabledAt) return false
    const used = await trx
      .from('auth_tokens')
      .where(match)
      .where('user_id', user.id)
      .whereNull('used_at')
      .whereRaw('expires_at > clock_timestamp()')
      .update({ used_at: new Date() })
    if (!used) return false
    if (action.purpose === 'verify') user.verifiedAt = DateTime.utc()
    else {
      user.password = action.password
      user.sessionVersion++
    }
    await user.save()
    return true
  })
}
