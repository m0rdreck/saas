import { configApp } from '@adonisjs/eslint-config'
import { react } from '@adonisjs/eslint-config/react'

export default configApp(...react, {
  files: ['app/core/**/*.ts', 'start/routes/core.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: [
              '**/field_service/**',
              '**/field_service.js',
              '#config/product',
              '**/product.js',
              '#controllers/customers_controller',
              '#validators/customers',
            ],
            message: 'Le socle doit fonctionner sans le module SAV.',
          },
        ],
      },
    ],
  },
})
