import env from '#start/env'
import { defineConfig, transports } from '@adonisjs/mail'

const user = env.get('SMTP_USER')
const password = env.get('SMTP_PASSWORD')
if (!!user !== !!password) throw new Error('Configure both SMTP_USER and SMTP_PASSWORD')
const port = env.get('SMTP_PORT', 1025)
const config = defineConfig({
  default: 'smtp',
  from: env.get('SMTP_FROM', 'no-reply@example.test'),
  mailers: {
    smtp: transports.smtp({
      host: env.get('SMTP_HOST', '127.0.0.1'),
      port,
      secure: port === 465,
      requireTLS: env.get('NODE_ENV') === 'production' && port !== 465,
      auth: user && password ? { type: 'login', user, pass: password.release() } : undefined,
    }),
  },
})
export default config
declare module '@adonisjs/mail/types' {
  export interface MailersList extends InferMailers<typeof config> {}
}
