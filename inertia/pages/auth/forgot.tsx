import AuthLayout from '~/layouts/auth'
import { Form, Link } from '@adonisjs/inertia/react'

export default function Forgot() {
  return (
    <>
      <h1 className="auth__title">Mot de passe oublié</h1>
      <p className="auth__sub">Saisissez votre email pour recevoir un lien valable 30 minutes.</p>
      <Form route="identity.forgot">
        {({ processing, errors }) => (
          <div className="auth__form">
            <label className="field">
              Email
              <input
                className="field__input"
                type="email"
                name="email"
                autoComplete="email"
                required
              />
            </label>
            <span className="field__error" role="alert">
              {errors.email}
            </span>
            <button className="btn btn--primary" disabled={processing}>
              Envoyer le lien
            </button>
            <Link route="session.create">Retour à la connexion</Link>
          </div>
        )}
      </Form>
    </>
  )
}
Forgot.layout = [AuthLayout]
