import PDFDocument from 'pdfkit'
import { DateTime } from 'luxon'
import type { Snapshot } from './snapshot.js'

type Photo = { bytes: Buffer; caption: string | null; kind: string }

const PARIS = 'Europe/Paris'
const KIND: Record<string, string> = { before: 'Avant', after: 'Après', other: 'Autre' }
const MARGIN = { top: 54, bottom: 78, left: 54, right: 54 } as const
const PHOTO_BOX = 300

function paris(value: string): DateTime {
  return DateTime.fromISO(value, { zone: 'utc' }).setZone(PARIS).setLocale('fr')
}
function dateTime(value: string): string {
  const d = paris(value)
  return d.isValid ? d.toFormat("d LLLL yyyy 'à' HH'h'mm") : value
}
function dateOnly(value: string): string {
  const d = paris(value)
  return d.isValid ? d.toFormat('d LLLL yyyy') : value
}
function duration(start: string, end: string): string | null {
  const s = paris(start)
  const e = paris(end)
  if (!s.isValid || !e.isValid) return null
  const mins = Math.max(0, Math.round(e.diff(s, 'minutes').minutes))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`
}
function filled(value: string | null | undefined): string {
  return value && value.trim() ? value.trim() : '—'
}

function contentWidth(doc: PDFKit.PDFDocument): number {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right
}
function ensureSpace(doc: PDFKit.PDFDocument, needed: number): void {
  if (doc.y + needed > doc.page.height - doc.page.margins.bottom) doc.addPage()
}

function field(doc: PDFKit.PDFDocument, key: string, value: string | null | undefined): void {
  const width = contentWidth(doc)
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#888888')
  doc.text(key.toUpperCase(), doc.page.margins.left, doc.y, { width, characterSpacing: 0.4 })
  doc.font('Helvetica').fontSize(10.5).fillColor('#111111')
  doc.text(filled(value), doc.page.margins.left, doc.y, { width, lineGap: 1 })
  doc.moveDown(0.35)
}

function party(
  doc: PDFKit.PDFDocument,
  x: number,
  top: number,
  width: number,
  title: string,
  rows: ReadonlyArray<readonly [string, string | null | undefined]>
): number {
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#888888')
  doc.text(title.toUpperCase(), x, top, { width, characterSpacing: 0.6 })
  doc.moveDown(0.25)
  for (const [key, value] of rows) {
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#444444')
    doc.text(key, x, doc.y, { width })
    doc.font('Helvetica').fontSize(10).fillColor('#111111')
    doc.text(filled(value).replace(/\s+/g, ' '), x, doc.y, { width, lineGap: 1 })
    doc.moveDown(0.2)
  }
  return doc.y - top
}

function heading(doc: PDFKit.PDFDocument, text: string): void {
  const width = contentWidth(doc)
  ensureSpace(doc, 48)
  doc.moveDown(0.5)
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#1a1a1a')
  doc.text(text, doc.page.margins.left, doc.y, { width })
  const y = doc.y + 2
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.margins.left + width, y)
    .lineWidth(0.5)
    .strokeColor('#dddddd')
    .stroke()
  doc.moveDown(0.5)
}

function body(doc: PDFKit.PDFDocument, value: string | null | undefined): void {
  doc.font('Helvetica').fontSize(10.5).fillColor('#222222')
  doc.text(filled(value), doc.page.margins.left, doc.y, {
    width: contentWidth(doc),
    align: 'left',
    lineGap: 2,
  })
}

function documentTitle(doc: PDFKit.PDFDocument, snapshot: Snapshot, logo?: Buffer): void {
  const width = contentWidth(doc) - (logo ? 104 : 0)
  if (logo)
    doc.image(logo, doc.page.margins.left + width + 8, doc.page.margins.top, {
      fit: [96, 42],
      align: 'right',
    })
  const { company } = snapshot
  doc.font('Helvetica-Bold').fontSize(20).fillColor('#111111')
  doc.text(filled(company.name), doc.page.margins.left, doc.page.margins.top, { width })
  if (company.legal_name && company.legal_name.trim()) {
    doc.font('Helvetica').fontSize(10).fillColor('#666666')
    doc.text(company.legal_name.trim(), { width })
  }
  doc.moveDown(0.4)
  doc.font('Helvetica-Bold').fontSize(14).fillColor('#1a1a1a')
  doc.text("Rapport d'intervention", { width })
  doc.font('Helvetica').fontSize(10).fillColor('#444444')
  doc.text(`Référence ${snapshot.reference} · Révision v${snapshot.revision}`, { width })
  doc.text(`Émis le ${dateOnly(snapshot.issuedAt)}`, { width })
  doc.moveDown(0.5)
  const y = doc.y
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.margins.left + width, y)
    .lineWidth(1)
    .strokeColor('#111111')
    .stroke()
  doc.moveDown(0.8)
}

function parties(doc: PDFKit.PDFDocument, snapshot: Snapshot): void {
  const { company, customer } = snapshot
  const gap = 24
  const colW = (contentWidth(doc) - gap) / 2
  const leftX = doc.page.margins.left
  const rightX = leftX + colW + gap
  const top = doc.y
  const lh = party(doc, leftX, top, colW, 'Prestataire', [
    ['Adresse', company.address],
    ['Courriel', company.contact_email],
    ['Téléphone', company.contact_phone],
  ])
  const rh = party(doc, rightX, top, colW, 'Client', [
    ['Nom', customer.name],
    ['Adresse', customer.address],
    ['Ville', customer.city],
  ])
  doc.y = top + Math.max(lh, rh)
  doc.moveDown(0.4)
}

function intervention(doc: PDFKit.PDFDocument, snapshot: Snapshot): void {
  const { visit, customer } = snapshot
  heading(doc, 'Intervention')
  field(doc, 'Prestation', visit.title)
  field(doc, 'Équipement', visit.equipment_label)
  field(doc, 'Adresse', visit.address_snapshot ?? customer.address)
  field(doc, 'Technicien', snapshot.technician)
  field(doc, 'Début réel', dateTime(visit.actual_start))
  field(doc, 'Fin réelle', dateTime(visit.actual_end))
  const d = duration(visit.actual_start, visit.actual_end)
  if (d) field(doc, 'Durée', d)
}

function report(doc: PDFKit.PDFDocument, snapshot: Snapshot): void {
  const r = snapshot.report
  heading(doc, 'Résumé')
  body(doc, r.summary)
  heading(doc, 'Actions réalisées')
  body(doc, r.actions)
  if (r.observations && r.observations.trim()) {
    heading(doc, 'Observations')
    body(doc, r.observations)
  }
  if (r.recommendations && r.recommendations.trim()) {
    heading(doc, 'Recommandations')
    body(doc, r.recommendations)
  }
}

function gallery(doc: PDFKit.PDFDocument, photos: Photo[]): void {
  if (!photos.length) return
  heading(doc, 'Photos')
  const width = contentWidth(doc)
  for (const photo of photos) {
    ensureSpace(doc, PHOTO_BOX + 36)
    const caption = photo.caption && photo.caption.trim() ? photo.caption.trim() : null
    const label = KIND[photo.kind] ?? 'Photo'
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#444444')
    doc.text(label + (caption ? ' — ' : ''), doc.page.margins.left, doc.y, {
      width,
      continued: caption !== null,
    })
    if (caption) {
      doc.font('Helvetica').fontSize(9).fillColor('#444444').text(caption, { width })
    }
    doc.moveDown(0.25)
    const top = doc.y
    doc.image(photo.bytes, doc.page.margins.left, top, { fit: [width, PHOTO_BOX], align: 'center' })
    doc.y = top + PHOTO_BOX
    doc.moveDown(0.8)
  }
}

function footers(doc: PDFKit.PDFDocument, snapshot: Snapshot): void {
  const range = doc.bufferedPageRange()
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i)
    const width = doc.page.width - doc.page.margins.left - doc.page.margins.right
    const y = doc.page.height - 46
    doc
      .moveTo(doc.page.margins.left, y - 6)
      .lineTo(doc.page.margins.left + width, y - 6)
      .lineWidth(0.5)
      .strokeColor('#e3e3e3')
      .stroke()
    doc.font('Helvetica').fontSize(8).fillColor('#999999')
    const pageNumber = `Page ${i + 1} / ${range.count}`
    doc.text(`${snapshot.reference} · Révision v${snapshot.revision}`, doc.page.margins.left, y, {
      lineBreak: false,
    })
    doc.text(pageNumber, doc.page.margins.left + width - doc.widthOfString(pageNumber), y, {
      lineBreak: false,
    })
  }
}

export async function renderPdf(
  snapshot: Snapshot,
  photos: Photo[],
  logo?: Buffer
): Promise<Buffer> {
  const issued = DateTime.fromISO(snapshot.issuedAt, { zone: 'utc' })
  const stamp = issued.isValid ? issued.toJSDate() : new Date(0)

  return await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = []
    let settled = false
    const settle = (error: Error | null, buffer?: Buffer): void => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(buffer as Buffer)
    }

    let doc: PDFKit.PDFDocument
    try {
      doc = new PDFDocument({
        size: 'A4',
        margins: { ...MARGIN },
        bufferPages: true,
        autoFirstPage: true,
        info: {
          Title: `Rapport ${snapshot.reference} v${snapshot.revision}`,
          Author: filled(snapshot.company.legal_name ?? snapshot.company.name),
          Subject: `Intervention — ${filled(snapshot.customer.name)}`,
          Creator: snapshot.company.name || 'Field Service',
          Producer: 'Field Service',
          CreationDate: stamp,
          ModDate: stamp,
        },
      })
    } catch (error) {
      settle(error as Error)
      return
    }

    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => settle(null, Buffer.concat(chunks)))
    doc.on('error', (error: Error) => settle(error))

    try {
      documentTitle(doc, snapshot, logo)
      parties(doc, snapshot)
      intervention(doc, snapshot)
      report(doc, snapshot)
      gallery(doc, photos)
      footers(doc, snapshot)
      doc.end()
    } catch (error) {
      settle(error as Error)
    }
  })
}
