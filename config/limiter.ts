import { defineConfig, stores } from '@adonisjs/limiter'

const config = defineConfig({
  default: 'database',
  stores: { database: stores.database({ tableName: 'rate_limits' }) },
})
export default config

declare module '@adonisjs/limiter/types' {
  export interface LimitersList extends InferLimiters<typeof config> {}
}
