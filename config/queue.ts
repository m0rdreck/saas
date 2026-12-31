import env from '#start/env'
import { defineConfig, drivers, exponentialBackoff } from '@adonisjs/queue'

export default defineConfig({
  default: env.get('QUEUE_DRIVER', 'database'),
  adapters: { database: drivers.database() },
  retry: { maxRetries: 3, backoff: exponentialBackoff() },
  locations: [
    './app/jobs/**/*.{ts,js}',
    ...(env.get('NODE_ENV') === 'test' ? ['./tests/helpers/jobs/**/*.{ts,js}'] : []),
  ],
})
