/**
 * Zero-dependency single-page PDF 1.4 generator for technical phytosanitary mission reports.
 */

const PDF_PAGE_WIDTH = 595
const PDF_PAGE_HEIGHT = 842
const MARGIN_LEFT = 48
const MAX_LINE_CHARS = 86

function toWinAnsiByte(char) {
  const code = char.charCodeAt(0)
  if (code <= 0xff) return code
  if (code === 0x2013 || code === 0x2014) return 0x2d // -
  if (code === 0x2018 || code === 0x2019) return 0x27 // '
  if (code === 0x201c || code === 0x201d) return 0x22 // "
  return 0x3f // ?
}

function encodeAscii(text) {
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i += 1) {
    bytes[i] = text.charCodeAt(i) & 0x7f
  }
  return bytes
}

function escapePdfStringBytes(text) {
  const raw = String(text ?? '')
  const out = []
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (ch === '\\' || ch === '(' || ch === ')') {
      out.push(0x5c, ch.charCodeAt(0))
    } else if (ch === '\r' || ch === '\n' || ch === '\t') {
      out.push(0x20)
    } else {
      out.push(toWinAnsiByte(ch))
    }
  }
  return new Uint8Array(out)
}

function concatBytes(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const buffer = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    buffer.set(chunk, offset)
    offset += chunk.length
  }
  return buffer
}

function wrapText(text, maxChars = MAX_LINE_CHARS) {
  const cleaned = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (!cleaned) return ['—']
  const words = cleaned.split(' ')
  const lines = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word.length > maxChars ? word.slice(0, maxChars) : word
    }
  }
  if (current) lines.push(current)
  return lines
}

function pushTextLine(streamChunks, fontKey, fontSize, x, y, text) {
  streamChunks.push(
    encodeAscii(`BT\n/${fontKey} ${fontSize} Tf\n1 0 0 1 ${x} ${y} Tm\n(`),
    escapePdfStringBytes(text),
    encodeAscii(') Tj\nET\n')
  )
}

function buildContentStream(report, labels) {
  const chunks = []
  let y = PDF_PAGE_HEIGHT - 56

  pushTextLine(chunks, 'F2', 17, MARGIN_LEFT, y, `AgriDron — ${labels.title}`)
  y -= 20
  pushTextLine(chunks, 'F1', 10, MARGIN_LEFT, y, `${labels.subtitle} | ${report.code} (${labels.statusText})`)
  y -= 14

  chunks.push(encodeAscii(`0.85 w\n${MARGIN_LEFT} ${y} m ${PDF_PAGE_WIDTH - MARGIN_LEFT} ${y} l S\n`))
  y -= 24

  const formattedDate = report.date ? new Date(report.date).toLocaleString() : '—'
  const completedText = report.completedAt ? new Date(report.completedAt).toLocaleString() : '—'

  const rows = [
    [labels.code, report.code || `M${report.missionId || report.id}`],
    [labels.status, labels.statusText],
    [labels.farm, report.farmName || '—'],
    [labels.parcel, report.parcelName || '—'],
    [labels.crop, report.crop || '—'],
    [labels.date, formattedDate],
    [labels.area, `${report.area ?? 0} ha`],
    [labels.operator, report.operator || '—'],
    [labels.treatmentType, report.treatmentType || '—'],
    [labels.product, report.product || '—'],
    [labels.dose, report.dose || '—'],
    [labels.appliedVolume, `${report.appliedVolume ?? 0} L`],
    [labels.progress, `${report.progress ?? 0}%`],
    [labels.flightHours, `${report.flightHours ?? 0} h`],
    [labels.completedAt, completedText]
  ]

  for (const [label, value] of rows) {
    pushTextLine(chunks, 'F2', 10, MARGIN_LEFT, y, `${label}:`)
    pushTextLine(chunks, 'F1', 10, MARGIN_LEFT + 170, y, String(value))
    y -= 20
  }

  y -= 8
  chunks.push(encodeAscii(`0.5 w\n${MARGIN_LEFT} ${y} m ${PDF_PAGE_WIDTH - MARGIN_LEFT} ${y} l S\n`))
  y -= 20

  pushTextLine(chunks, 'F2', 11, MARGIN_LEFT, y, labels.coverageTitle)
  y -= 18

  const obsLines = wrapText(report.observations || labels.defaultObservation)
  for (const line of obsLines) {
    if (y < 60) break
    pushTextLine(chunks, 'F1', 10, MARGIN_LEFT, y, line)
    y -= 15
  }

  return concatBytes(chunks)
}

function buildPdfBlob(report, labels) {
  const streamBytes = buildContentStream(report, labels)

  const objects = [
    encodeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'),
    encodeAscii('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'),
    encodeAscii(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_WIDTH} ${PDF_PAGE_HEIGHT}] ` +
      '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n'
    ),
    encodeAscii('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'),
    encodeAscii('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'),
    concatBytes([
      encodeAscii(`6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`),
      streamBytes,
      encodeAscii('\nendstream\nendobj\n')
    ])
  ]

  const header = encodeAscii('%PDF-1.4\n')
  const parts = [header]
  const offsets = [0]
  let cursor = header.length

  for (const objBytes of objects) {
    offsets.push(cursor)
    parts.push(objBytes)
    cursor += objBytes.length
  }

  const xrefStart = cursor
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  parts.push(encodeAscii(xref))

  return new Blob(parts, { type: 'application/pdf' })
}

/**
 * Generates a PDF report file and triggers browser download.
 * @param {Object} report
 * @param {Object} labels
 * @returns {Blob|null}
 */
export function exportMissionReportPdf(report, labels) {
  if (!report) return null
  const blob = buildPdfBlob(report, labels)
  const fileName = `agridron-report-${String(report.code || report.id || 'mission').replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  return blob
}
