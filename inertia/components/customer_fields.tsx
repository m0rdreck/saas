const labels = {
  name: 'Nom',
  email: 'E-mail',
  phone: 'Téléphone',
  address: 'Adresse',
  city: 'Ville',
  internal_notes: 'Notes internes',
}
export type Customer = {
  id: string
  type: 'individual' | 'business'
  version: number
  archived_at: string | null
} & Record<keyof typeof labels, string | null>
export default function CustomerFields({ customer }: { customer?: Customer }) {
  return (
    <>
      <label className="field">
        Type
        <select name="type" className="field__input" defaultValue={customer?.type}>
          <option value="individual">Particulier</option>
          <option value="business">Entreprise</option>
        </select>
      </label>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((name) => (
        <label key={name} className="field">
          {labels[name]}
          {name === 'internal_notes' || name === 'address' ? (
            <textarea className="field__input" name={name} defaultValue={customer?.[name] ?? ''} />
          ) : (
            <input
              className="field__input"
              name={name}
              required={name === 'name'}
              type={name === 'email' ? 'email' : 'text'}
              defaultValue={customer?.[name] ?? ''}
            />
          )}
        </label>
      ))}
    </>
  )
}
