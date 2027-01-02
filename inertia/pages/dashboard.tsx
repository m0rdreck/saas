import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form } from '@adonisjs/inertia/react'

type Space = { id: string; name: string; role: string; last: boolean }
export default function Dashboard({ spaces }: { spaces: Space[] }) {
  return (
    <Page
      title="Mes organisations"
      description="Choisissez votre espace de travail ou créez une organisation."
    >
      <div className="auth__form">
        {spaces.map((space) => (
          <Form key={space.id} route="tenancy.select" routeParams={{ tenantId: space.id }}>
            <button className="btn btn--secondary">
              {space.name} · {space.role === 'owner' ? 'Propriétaire' : 'Technicien'}
              {space.last ? ' · Dernier espace' : ''}
            </button>
          </Form>
        ))}
        <Form route="tenancy.store">
          {({ errors, processing }) => (
            <div className="auth__form">
              <label className="field">
                Nom de la nouvelle organisation
                <input className="field__input" name="name" required maxLength={120} />
              </label>
              <span role="alert" className="field__error">
                {errors.name}
              </span>
              <button className="btn btn--primary" disabled={processing}>
                Créer mon organisation
              </button>
            </div>
          )}
        </Form>
        <details className="panel">
          <summary>Installer sur mon téléphone</summary>
          <div className="auth__form">
            <p>
              <strong>iPhone ou iPad</strong> · Dans Safari, ouvrez le menu de partage, puis
              choisissez « Sur l’écran d’accueil » et « Ajouter ».
            </p>
            <p>
              <strong>Android</strong> · Dans Chrome, ouvrez le menu ⋮ et choisissez « Ajouter à
              l’écran d’accueil » ou « Installer l’application ». Confirmez le choix proposé.
            </p>
            <p className="section__description">
              Si l’option manque, vous pouvez continuer dans le navigateur. Une connexion reste
              nécessaire pour enregistrer vos modifications.
            </p>
          </div>
        </details>
      </div>
    </Page>
  )
}
Dashboard.layout = [AppLayout]
