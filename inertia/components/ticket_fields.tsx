export const states = {
  open: 'Ouvert',
  in_progress: 'En cours',
  waiting: 'En attente',
  resolved: 'Résolu',
  closed: 'Clos',
}
export type Ticket = {
  id: string
  customer_id: string
  subject: string
  description: string
  priority: string
  status: keyof typeof states
  reference: number
  version: number
}
export default function TicketFields({ ticket }: { ticket?: Ticket }) {
  return (
    <>
      <label className="field">
        Objet
        <input
          name="subject"
          required
          maxLength={180}
          defaultValue={ticket?.subject}
          className="field__input"
        />
      </label>
      <label className="field">
        Description
        <textarea
          name="description"
          required
          maxLength={8000}
          defaultValue={ticket?.description}
          className="field__input"
        />
      </label>
      <label className="field">
        Priorité
        <select name="priority" defaultValue={ticket?.priority} className="field__input">
          <option value="normal">Normale</option>
          <option value="high">Haute</option>
        </select>
      </label>
    </>
  )
}
