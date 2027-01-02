import '@adonisjs/inertia/types'

import type React from 'react'
import type { Prettify } from '@adonisjs/core/types/common'

type ExtractProps<T> =
  T extends React.FC<infer Props>
    ? Prettify<Omit<Props, 'children'>>
    : T extends React.Component<infer Props>
      ? Prettify<Omit<Props, 'children'>>
      : never

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'accept': ExtractProps<(typeof import('../../inertia/pages/accept.tsx'))['default']>
    'auth/forgot': ExtractProps<(typeof import('../../inertia/pages/auth/forgot.tsx'))['default']>
    'auth/login': ExtractProps<(typeof import('../../inertia/pages/auth/login.tsx'))['default']>
    'auth/reset': ExtractProps<(typeof import('../../inertia/pages/auth/reset.tsx'))['default']>
    'auth/signup': ExtractProps<(typeof import('../../inertia/pages/auth/signup.tsx'))['default']>
    'auth/verify': ExtractProps<(typeof import('../../inertia/pages/auth/verify.tsx'))['default']>
    'dashboard': ExtractProps<(typeof import('../../inertia/pages/dashboard.tsx'))['default']>
    'errors/not_found': ExtractProps<(typeof import('../../inertia/pages/errors/not_found.tsx'))['default']>
    'errors/server_error': ExtractProps<(typeof import('../../inertia/pages/errors/server_error.tsx'))['default']>
    'field_service/customers/index': ExtractProps<(typeof import('../../inertia/pages/field_service/customers/index.tsx'))['default']>
    'field_service/customers/show': ExtractProps<(typeof import('../../inertia/pages/field_service/customers/show.tsx'))['default']>
    'field_service/interventions/index': ExtractProps<(typeof import('../../inertia/pages/field_service/interventions/index.tsx'))['default']>
    'field_service/interventions/show': ExtractProps<(typeof import('../../inertia/pages/field_service/interventions/show.tsx'))['default']>
    'field_service/tickets/index': ExtractProps<(typeof import('../../inertia/pages/field_service/tickets/index.tsx'))['default']>
    'field_service/tickets/show': ExtractProps<(typeof import('../../inertia/pages/field_service/tickets/show.tsx'))['default']>
    'home': ExtractProps<(typeof import('../../inertia/pages/home.tsx'))['default']>
    'members': ExtractProps<(typeof import('../../inertia/pages/members.tsx'))['default']>
    'settings': ExtractProps<(typeof import('../../inertia/pages/settings.tsx'))['default']>
    'workspace': ExtractProps<(typeof import('../../inertia/pages/workspace.tsx'))['default']>
  }
}
