export type Snapshot = {
  reference: string
  revision: number
  issuedAt: string
  company: {
    name: string
    legal_name: string | null
    address: string | null
    contact_email: string | null
    contact_phone: string | null
  }
  customer: { name: string; address: string | null; city: string | null }
  technician: string
  visit: {
    title: string
    address_snapshot: string | null
    equipment_label: string | null
    actual_start: string
    actual_end: string
  }
  report: {
    summary: string
    actions: string
    observations?: string | null
    recommendations?: string | null
  }
}
