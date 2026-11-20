/**
 * Light cleanup of assistant markdown. Does not force tables↔lists —
 * Gemini chooses the format; we only tidy what it already wrote.
 */

const AMOUNT_RE =
  /(?:₡|\$|USD|CRC)?\s*-?\d{1,3}(?:[.\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?\s*(?:CRC|USD|colones)?/i

function cleanConceptName(name) {
  let s = String(name || '').trim()
  s = s.replace(/\*\*/g, '')
  const parts = s.split(/\s+[—–-]\s+/)
  if (parts.length === 2) {
    const [left, right] = parts.map((p) => p.trim())
    if (left && right && right.length <= left.length + 8) s = right
  }
  return s.replace(/\s+/g, ' ').trim()
}

function looksLikeAmount(text) {
  const t = String(text || '').trim()
  if (!t) return false
  return /^(?:₡|\$)?\s*-?\d/.test(t) || AMOUNT_RE.test(t)
}

function normalizeBulletAmountLine(line) {
  const trimmed = String(line || '').trim()
  const bullet = trimmed.match(/^[-*•]\s+(.+)$/)
  const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/)
  const body = (bullet || ordered)?.[1]
  if (!body) return null

  const split =
    body.match(/^(.+?)\s*:\s+(.+)$/) ||
    body.match(/^(.+?)\s+[—–]\s+(.+)$/)
  if (!split) return null

  const concept = cleanConceptName(split[1])
  let amount = String(split[2] || '').trim()
  if (!concept || !looksLikeAmount(amount.replace(/\*\*/g, ''))) return null

  if (!/\*\*.+\*\*/.test(amount)) amount = `**${amount.replace(/\*\*/g, '')}**`
  const isTotal = /^total\b/i.test(concept.replace(/\*\*/g, ''))
  const label = isTotal ? `**${concept.replace(/\*\*/g, '')}**` : concept
  return `- ${label}: ${amount}`
}

function tidyBulletAmountBlocks(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => normalizeBulletAmountLine(line) || line)
    .join('\n')
}

function ensureBlockSpacing(text) {
  let out = String(text || '')
  out = out.replace(/([^\n])\n(\|.+\|\n\|[-:| ]+\|)/g, '$1\n\n$2')
  out = out.replace(/(\|[-:| ]+\|(?:\n\|.+\|)+)\n([^\n|])/g, '$1\n\n$2')
  out = out.replace(/([^\n])\n([-*•]\s+)/g, (full, prev, bullet, offset, str) => {
    const prevLine = (str.slice(0, offset).split('\n').pop() || '').trim()
    if (!prevLine || /^[-*•]\s+/.test(prevLine) || /^\d+[.)]\s+/.test(prevLine)) {
      return `${prev}\n${bullet}`
    }
    return `${prev}\n\n${bullet}`
  })
  return out
}

function boldLoneKeyFigures(text) {
  return String(text || '').replace(
    /(^|[^*\d₡$])((?:₡|\$)\s?\d[\d.\s]*\d(?:\s*(?:CRC|USD))?)/g,
    (full, lead, amount) => {
      if (full.includes('**')) return full
      return `${lead}**${amount.trim()}**`
    },
  )
}

function stripHarshHeadings(text) {
  return String(text || '')
    .split('\n')
    .map((line) => {
      const m = line.match(/^#{1,6}\s+(.+)$/)
      if (!m) return line
      return `**${m[1].trim()}**`
    })
    .join('\n')
}

function tidyBlankLines(text) {
  return String(text || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function prettifyAssistantReply(raw) {
  let text = String(raw || '').trim()
  if (!text) return text

  text = stripHarshHeadings(text)
  text = tidyBulletAmountBlocks(text)
  text = ensureBlockSpacing(text)
  text = boldLoneKeyFigures(text)
  text = tidyBlankLines(text)
  return text
}
