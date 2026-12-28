import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib'
import { zipSync } from 'fflate'
import { filename, markBox } from './plan.js'

// Convert display coordinates (bottom left origin) to the PDF crop box.
export function geometry(page, turn) {
  const { x, y, width: w, height: h } = page.getCropBox()
  const angle = (((page.getRotation().angle + turn) % 360) + 360) % 360
  const [width, height] = angle % 180 ? [h, w] : [w, h]
  function point(u, v) {
    if (angle === 90) return { x: x + w - v, y: y + u }
    if (angle === 180) return { x: x + w - u, y: y + h - v }
    if (angle === 270) return { x: x + v, y: y + h - u }
    return { x: x + u, y: y + v }
  }
  return { width, height, angle, point }
}

function decorate(page, turn, options, stamp, font, num) {
  const { width: w, height: h, angle, point } = geometry(page, turn)
  page.setRotation(degrees(angle))
  if (stamp) {
    const { width, height } = markBox(w, h, stamp.width / stamp.height, options)
    const theta = (-options.angle * Math.PI) / 180
    const x = (w - width * Math.cos(theta) + height * Math.sin(theta)) / 2
    const y = (h - height * Math.cos(theta) - width * Math.sin(theta)) / 2
    page.drawImage(stamp, {
      ...point(x, y),
      width,
      height,
      rotate: degrees(angle - options.angle),
      opacity: options.alpha / 100,
    })
  }
  if (font) {
    const str = String(num)
    const size = Math.min(w, h) * 0.024
    const len = font.widthOfTextAtSize(str, size)
    const base = h * 0.035
    page.drawRectangle({
      ...point((w - len - size) / 2, base - size * 0.32),
      width: len + size,
      height: 1.42 * size,
      rotate: degrees(angle),
      color: rgb(1, 1, 1),
      opacity: 0.92,
    })
    page.drawText(str, {
      ...point((w - len) / 2, base),
      size,
      font,
      rotate: degrees(angle),
      color: rgb(0.09, 0.09, 0.09),
    })
  }
}

export async function assemble({ sources, groups, options, name, watermark }, progress = () => {}) {
  const loaded = new Map()
  const result = Object.create(null),
    base = filename(name)
  const total = groups.reduce((count, g) => count + g.length, 0)
  if (!total || groups.some((g) => !g.length)) throw Error('No output pages.')
  let done = 0
  for (const [i, group] of groups.entries()) {
    const output = await PDFDocument.create()
    output.setTitle(base)
    output.setCreator('PDFnex')
    const stamp = options.mark && watermark ? await output.embedPng(watermark) : null
    const font = options.number ? await output.embedFont(StandardFonts.HelveticaBold) : null
    const order = Array(group.length)
    const bySource = new Map()
    group.forEach((p, j) => {
      if (!bySource.has(p.doc)) bySource.set(p.doc, [])
      bySource.get(p.doc).push({ ...p, pos: j })
    })
    for (const [id, entries] of bySource) {
      if (!loaded.has(id)) {
        const file = sources.find((s) => s.id === id).file
        loaded.set(id, await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false }))
      }
      // One copy operation per source shares fonts and images. Duplicate
      // pages get independent content streams before applying overlays.
      const used = new Set(),
        batches = [[]]
      for (const e of entries) {
        if (used.has(e.index)) batches.push([e])
        else {
          used.add(e.index)
          batches[0].push(e)
        }
      }
      for (const batch of batches) {
        const pages = await output.copyPages(
          loaded.get(id),
          batch.map((e) => e.index)
        )
        batch.forEach((e, k) => {
          order[e.pos] = pages[k]
        })
        done += batch.length
        progress(done, total)
      }
    }
    order.forEach((page, j) => {
      decorate(page, group[j].turn, options, stamp, font, j + 1)
      output.addPage(page)
    })
    const bytes = await output.save({ updateFieldAppearances: false })
    if (groups.length === 1) return { bytes, filename: base + '.pdf', type: 'application/pdf' }
    result[
      base + '-' + String(i + 1).padStart(Math.max(2, String(groups.length).length), '0') + '.pdf'
    ] = bytes
  }
  return { bytes: zipSync(result, { level: 0 }), filename: base + '.zip', type: 'application/zip' }
}
