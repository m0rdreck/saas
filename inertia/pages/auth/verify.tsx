import AuthLayout from '~/layouts/auth'
import { Form } from '@adonisjs/inertia/react'
import { useLinkToken } from '~/hooks/use_link_token'

export default function Verify() {
  const token = useLinkToken()
  return (
    <>
      <h1 className="auth__title">Confirmez votre email</h1>
      <p className="auth__sub">
        Ouvrez le lien reçu par email dans le navigateur où vous êtes connecté. Il reste valable 24
        heures.
      </p>
      <div className="auth__form">
        {token && (
          <Form route="identity.verify">
            {({ processing, errors }) => (
              <>
                <input type="hidden" name="token" value={token} />
                <button className="btn btn--primary btn--block" disabled={processing}>
                  Confirmer mon email
                </button>
                <span className="field__error" role="alert">
                  {errors.token}
                </span>
              </>
            )}
          </Form>
        )}
        <Form route="identity.resend">
          {({ processing }) => (
            <button className="btn" disabled={processing}>
              Renvoyer le lien
            </button>
          )}
        </Form>
        <Form route="session.destroy">
          <button className="btn">Se déconnecter</button>
        </Form>
      </div>
    </>
  )
}
Verify.layout = [AuthLayout]
