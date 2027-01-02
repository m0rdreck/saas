import saas from '#config/saas'
import product, { publicInfo } from '#config/product'
import { registerProductRoutes } from './routes/product.js'
import { registerCoreRoutes } from './routes/core.js'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

const limit = (action: string, ...fields: string[]) => middleware.identity({ action, fields })
router
  .on('/')
  .renderInertia('home', {
    brand: saas.brand.name,
    headline: product.headline,
    description: product.description,
    days: product.plans.trial.durationDays,
    publicInfo,
  })
  .as('home')

router
  .group(() => {
    router.get('/register', [controllers.NewAccount, 'create'])
    router
      .post('/register', [controllers.NewAccount, 'store'])
      .use(limit('register', 'email', 'fullName', 'password', 'passwordConfirmation'))
    router.get('/signup', [controllers.NewAccount, 'create']).as('signup')
    router
      .post('/signup', [controllers.NewAccount, 'store'])
      .as('signup.store')
      .use(limit('register', 'email', 'fullName', 'password', 'passwordConfirmation'))
    router.get('/login', [controllers.Session, 'create'])
    router.post('/login', [controllers.Session, 'store']).use(limit('login', 'email', 'password'))
    router.on('/forgot-password').renderInertia('auth/forgot', {}).as('forgot')
    router.post('/forgot-password', [controllers.Identity, 'forgot']).use(limit('forgot', 'email'))
  })
  .use(middleware.guest())

router.on('/reset-password').renderInertia('auth/reset', {}).as('reset')
router
  .post('/reset-password', [controllers.Identity, 'reset'])
  .use(limit('reset', 'token', 'password', 'passwordConfirmation'))

router
  .group(() => {
    router.on('/verify-email').renderInertia('auth/verify', {}).as('verify')
    router.post('/verify-email', [controllers.Identity, 'verify']).use(limit('verify', 'token'))
    router.post('/verify-email/resend', [controllers.Identity, 'resend']).use(limit('resend'))
    router.post('/logout', [controllers.Session, 'destroy'])
    router.get('/dashboard', ({ response }) => response.redirect('/app')).use(middleware.verified())
  })
  .use(middleware.auth())
registerCoreRoutes()
registerProductRoutes()
