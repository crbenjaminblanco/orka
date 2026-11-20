/**
 * Lightweight, dependency-free markdown → safe HTML for chat bubbles.
 * Supports: paragraphs, line breaks, **bold**, *italic*, `code`,
 * unordered (- / *) and ordered (1.) lists, and GFM pipe tables.
 */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatInline(text) {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  return out
}

function isTableSeparator(line) {
  return /^\|?[\s:|-]+\|[\s:|-]*\|?$/.test(line) && /\|/.test(line) && /-/.test(line)
}

function splitTableRow(line) {
  let row = String(line || '').trim()
  if (row.startsWith('|')) row = row.slice(1)
  if (row.endsWith('|')) row = row.slice(0, -1)
  return row.split('|').map((cell) => cell.trim())
}

function parseAlignments(separatorLine) {
  return splitTableRow(separatorLine).map((cell) => {
    const left = cell.startsWith(':')
    const right = cell.endsWith(':')
    if (left && right) return 'center'
    if (right) return 'right'
    if (left) return 'left'
    return ''
  })
}

function cellClass(index, colCount, align) {
  const classes = []
  if (index === 0) classes.push('chat-table__cell--label')
  if (index === colCount - 1 && colCount > 1) classes.push('chat-table__cell--value')
  if (align === 'right') classes.push('chat-table__cell--num')
  return classes.length ? ` class="${classes.join(' ')}"` : ''
}

function renderTable(headerLine, separatorLine, bodyLines) {
  const headers = splitTableRow(headerLine)
  const aligns = parseAlignments(separatorLine)
  const colCount = headers.length
  const head = headers
    .map((cell, i) => {
      const align = aligns[i]
      const style = align ? ` style="text-align:${align}"` : ''
      return `<th${cellClass(i, colCount, align)}${style}>${formatInline(cell)}</th>`
    })
    .join('')

  const body = bodyLines
    .map((line) => {
      const cells = splitTableRow(line)
      const isTotal = /total/i.test(cells[0] || '')
      const tds = headers
        .map((_, i) => {
          const align = aligns[i]
          const style = align ? ` style="text-align:${align}"` : ''
          return `<td${cellClass(i, colCount, align)}${style}>${formatInline(cells[i] || '')}</td>`
        })
        .join('')
      return `<tr${isTotal ? ' class="chat-table__row--total"' : ''}>${tds}</tr>`
    })
    .join('')

  const colsClass = colCount <= 2 ? ' chat-table--compact' : ''
  return `<div class="chat-table-wrap"><table class="chat-table${colsClass}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
}

export function formatChatMarkdown(raw) {
  const source = String(raw || '').trim()
  if (!source) return ''

  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let paragraph = []
  let listType = null
  let listItems = []

  function flushParagraph() {
    if (!paragraph.length) return
    const html = paragraph.map((line) => formatInline(line)).join('<br />')
    blocks.push(`<p>${html}</p>`)
    paragraph = []
  }

  function flushList() {
    if (!listType || !listItems.length) {
      listType = null
      listItems = []
      return
    }
    const tag = listType === 'ol' ? 'ol' : 'ul'
    const items = listItems.map((item) => `<li>${formatInline(item)}</li>`).join('')
    blocks.push(`<${tag}>${items}</${tag}>`)
    listType = null
    listItems = []
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }

    const next = (lines[i + 1] || '').trim()
    if (trimmed.includes('|') && isTableSeparator(next)) {
      flushParagraph()
      flushList()
      const body = []
      i += 2
      while (i < lines.length) {
        const bodyLine = lines[i].trim()
        if (!bodyLine || !bodyLine.includes('|')) {
          i -= 1
          break
        }
        body.push(bodyLine)
        i += 1
      }
      blocks.push(renderTable(trimmed, next, body))
      continue
    }

    const unordered = trimmed.match(/^[-*•]\s+(.+)$/)
    const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/)

    if (unordered) {
      flushParagraph()
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(unordered[1])
      continue
    }

    if (ordered) {
      flushParagraph()
      if (listType && listType !== 'ol') flushList()
      listType = 'ol'
      listItems.push(ordered[1])
      continue
    }

    flushList()
    paragraph.push(trimmed)
  }

  flushParagraph()
  flushList()

  return blocks.join('')
}
