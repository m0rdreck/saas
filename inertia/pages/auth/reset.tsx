import AuthLayout from '~/layouts/auth'
import { Form, Link } from '@adonisjs/inertia/react'
import { useLinkToken } from '~/hooks/use_link_token'

export default function Reset() {
  const token = useLinkToken()
  return (
    <>
      <h1 className="auth__title">Nouveau mot de passe</h1>
      <p className="auth__sub">
        Choisissez de 8 à 128 caractères. Vos autres sessions seront fermées.
      </p>
      {token ? (
        <Form route="identity.reset">
          {({ processing, errors }) => (
            <div className="auth__form">
              <input type="hidden" name="token" value={token} />
              <span className="field__error" role="alert">
                {errors.token}
              </span>
              {(['password', 'passwordConfirmation'] as const).map((name) => (
                <label key={name} className="field">
                  {name === 'password' ? 'Mot de passe' : 'Confirmation'}
                  <input
                    className="field__input"
                    type="password"
                    autoComplete="new-password"
                    name={name}
                    minLength={8}
                    maxLength={128}
                    required
                  />
                  <span className="field__error" role="alert">
                    {errors[name]}
                  </span>
                </label>
              ))}
              <button className="btn btn--primary" disabled={processing}>
                Enregistrer
              </button>
            </div>
          )}
        </Form>
      ) : (
        <p>Ouvrez le lien reçu par email.</p>
      )}
      <Link route="forgot" className="il">
        Demander un autre lien
      </Link>
    </>
  )
}
Reset.layout = [AuthLayout]
