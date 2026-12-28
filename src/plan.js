// Plans use stable page IDs, even when two pages reference the same source index.
export const defaults = {
  mark: false,
  words: 'DRAFT',
  family: 'DM',
  angle: -32,
  size: 58,
  alpha: 32,
  color: '#e24220',
  number: false,
}
export function move(array, from, to) {
  if (from < 0 || to < 0 || from >= array.length || to >= array.length || from === to) return array
  const copy = array.slice()
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}

export function filename(raw) {
  const clean = String(raw)
    .trim()
    .replace(/\.(pdf|zip)$/i, '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/^\.+/, '')
    .slice(0, 84)
    .replace(/[. ]+$/, '')
  if (!clean) return 'PDFnex'
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(clean) ? '_' + clean : clean
}

export function ranges(raw, pages) {
  const seen = new Set()
  return raw.split(',').map((token) => {
    const parts = token.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
    if (!parts) throw Error('Use page numbers and ranges, like 1-3, 5.')
    const a = Number(parts[1]),
      b = Number(parts[2] || parts[1])
    if (a < 1 || b < a || b > pages.length)
      throw Error('Use increasing ranges between 1 and ' + pages.length + '.')
    const group = pages.slice(a - 1, b)
    for (const page of group) {
      if (seen.has(page.id)) throw Error('Page ranges must not overlap.')
      seen.add(page.id)
    }
    return group
  })
}

export function plan(pages, mode, selected, n, raw) {
  if (!pages.length) throw Error('Add PDFs to get started.')
  if (mode === 'custom') return ranges(raw, pages)
  if (mode === 'chunks') {
    const size = Number(n)
    if (!Number.isInteger(size) || size < 1 || size > pages.length)
      throw Error('Choose a group size from 1 to ' + pages.length + '.')
    return Array.from({ length: Math.ceil(pages.length / size) }, (_, i) =>
      pages.slice(i * size, (i + 1) * size)
    )
  }
  if (mode === 'pick') {
    const chosen = pages.filter((p) => selected.has(p.id))
    if (!chosen.length) throw Error('Select one or more pages to extract.')
    return [chosen]
  }
  return [pages]
}
export function validateBatch(files, docs, split) {
  if (!files.length) throw Error('Choose a PDF to continue.')
  if (split && files.length !== 1) throw Error('Choose one PDF to split, or use Merge for several PDFs.')
  if (files.length + docs.length > 15) throw Error('A project can hold up to 15 PDFs.')
  const limit = split ? 100 : 150
  if ([...files, ...docs.map((d) => d.file)].reduce((a, b) => a + b.size, 0) > limit * 1024 * 1024)
    throw Error('Choose files totaling ' + limit + ' MB or less.')
  for (const f of files) {
    if (
      !/\.pdf$/i.test(f.name) ||
      !['', 'application/pdf', 'application/octet-stream', 'application/x-pdf'].includes(f.type)
    )
      throw Error(f.name + ' is not a PDF. Choose a .pdf file.')
    if (!f.size) throw Error(f.name + ' is empty. Choose another PDF.')
  }
}

export function markBox(w, h, aspect, options) {
  const angle = (options.angle * Math.PI) / 180
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle))
  const width = Math.min(
    (w * options.size) / 100,
    (w * 0.92) / (c + s / aspect),
    (h * 0.88) / (s + c / aspect)
  )
  return { width, height: width / aspect }
}
