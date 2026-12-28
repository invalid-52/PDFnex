import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument, degrees } from 'pdf-lib'
import { unzipSync } from 'fflate'
import { defaults, filename, move, ranges, plan, validateBatch, markBox } from '../src/plan.js'
import { assemble, geometry } from '../src/export.js'
const pages = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  doc: Math.floor(i / 2),
  index: i % 2,
  turn: 0,
}))
const sources = await Promise.all(
  ['Forma', 'Linea', 'Studio'].map(async (n, id) => ({
    id,
    file: new Blob([await readFile('public/samples/' + n + '.pdf')]),
  }))
)
const output = (groups, options = defaults) =>
  assemble({ groups, sources, options, name: 'Design studies' })
test('page moves do not mutate the history snapshot', () => {
  const next = move(pages, 0, 3)
  assert.equal(pages[0].id, 1)
  assert.equal(next[3].id, 1)
  assert.equal(move(pages, 0, -1), pages)
})
test('safe filenames, extensions and Windows reserved names', () => {
  assert.equal(filename(' ../Nex:File.pdf '), '-Nex-File')
  assert.equal(filename('aux.zip'), '_aux')
  assert.equal(filename('...'), 'PDFnex')
})
test('ranges accept spaces and reject invalid or overlapping groups', () => {
  assert.deepEqual(
    ranges('1 – 3, 6', pages)
      .flat()
      .map((p) => p.id),
    [1, 2, 3, 6]
  )
  for (const bad of ['', '-1', '0', '2.3', '+1', '2,', '4–3', '1-3,3', '7', '2,2', '1-99999999999'])
    assert.throws(() => ranges(bad, pages))
})
test('selection follows current order, only selected pages are extracted', () => {
  assert.deepEqual(plan(pages, 'pick', new Set([5, 1])), [[pages[0], pages[4]]])
  assert.throws(() => plan(pages, 'pick', new Set()))
})
test('fixed chunks keep the final partial group', () => {
  assert.deepEqual(
    plan(pages, 'chunks', null, 4).map((a) => a.length),
    [4, 2]
  )
  for (const invalid of [0, -1, 1.2, '', 7, Infinity])
    assert.throws(() => plan(pages, 'chunks', null, invalid))
})
test('empty, non-PDF and oversize files are refused before parsing', () => {
  const f = { name: 'doc.pdf', type: 'application/pdf', size: 1 }
  for (const diff of [
    { size: 0 },
    { type: 'image/png' },
    { name: 'bad.txt' },
    { size: 151 * 1024 ** 2 },
  ]) {
    assert.throws(() => validateBatch([{ ...f, ...diff }], [], false))
  }
  assert.throws(() => validateBatch([f, f], [], true))
  assert.throws(() => validateBatch([{ ...f, size: 101 * 1024 ** 2 }], [], true))
  assert.throws(() => validateBatch(Array(16).fill(f), [], false))
  validateBatch(Array(15).fill(f), [], false)
})
test('direct split and cumulative merge limits include the exact byte boundary', () => {
  const file = (size) => ({ name: 'sample.pdf', type: 'application/pdf', size })
  const mb = 1024 ** 2
  validateBatch([file(100 * mb)], [], true)
  assert.throws(() => validateBatch([file(100 * mb + 1)], [], true), /100 MB/)
  const docs = [{ file: file(90 * mb) }]
  validateBatch([file(60 * mb)], docs, false)
  assert.throws(() => validateBatch([file(60 * mb + 1)], docs, false), /150 MB/)
})
test('merged PDF has all pages, new title and original media size', async () => {
  const { bytes, filename } = await output([pages])
  const pdf = await PDFDocument.load(bytes)
  assert.equal(filename, 'Design studies.pdf')
  assert.equal(pdf.getPageCount(), 6)
  assert.equal(pdf.getTitle(), 'Design studies')
  assert.deepEqual(pdf.getPage(0).getSize(), { width: 480, height: 660 })
})
test('multi-range ZIP reopens into PDFs with expected page counts', async () => {
  const groups = plan(pages, 'custom', null, 0, '1-3,4-5,6')
  const { bytes, type } = await output(groups)
  assert.equal(type, 'application/zip')
  const files = unzipSync(bytes)
  assert.deepEqual(Object.keys(files), [
    'Design studies-01.pdf',
    'Design studies-02.pdf',
    'Design studies-03.pdf',
  ])
  for (const [i, data] of Object.values(files).entries()) {
    assert.equal((await PDFDocument.load(data)).getPageCount(), groups[i].length)
  }
})
test('independent rotations on duplicate pages and interleaved sources', async () => {
  const seq = [{ ...pages[0], turn: 90 }, pages[2], { ...pages[0], turn: 270 }, pages[0]]
  const { bytes } = await output([seq], { ...defaults, number: true })
  const pdf = await PDFDocument.load(bytes)
  assert.deepEqual(
    pdf.getPages().map((p) => p.getRotation().angle),
    [90, 0, 270, 0]
  )
})
test('crop origin, source rotation and page turns compose', async () => {
  const doc = await PDFDocument.create(),
    p = doc.addPage([500, 700])
  p.setCropBox(10, 20, 400, 600)
  p.setRotation(degrees(90))
  const g = geometry(p, 0)
  assert.deepEqual(g.point(0, 0), { x: 410, y: 20 })
  assert.deepEqual(geometry(p, 90).point(0, 0), { x: 410, y: 620 })
  assert.deepEqual(geometry(p, 180).point(0, 0), { x: 10, y: 620 })
  assert.deepEqual(geometry(p, 270).point(0, 0), { x: 10, y: 20 })
})
test('mixed page sizes keep their original dimensions and order', async () => {
  const doc = await PDFDocument.create()
  doc.addPage([240, 600])
  doc.addPage([820, 500])
  const { bytes } = await assemble({
    sources: [{ id: 0, file: new Blob([await doc.save()]) }],
    groups: [[pages[1], pages[0]]],
    name: 'mixed',
    options: defaults,
  })
  assert.deepEqual(
    (await PDFDocument.load(bytes)).getPages().map((p) => p.getSize()),
    [
      { width: 820, height: 500 },
      { width: 240, height: 600 },
    ]
  )
})
test('angled stamps stay in bounds on unusually wide and narrow pages', () => {
  for (const [w, h] of [
    [140, 800],
    [920, 210],
  ])
    for (const angle of [-90, -42, 0, 55, 90]) {
      const { width, height } = markBox(w, h, 2, { angle, size: 92 })
      const rad = (Math.PI * angle) / 180,
        c = Math.abs(Math.cos(rad)),
        s = Math.abs(Math.sin(rad))
      assert.ok(width * c + height * s < w && width * s + height * c < h)
    }
})
test('custom range overlap 1-3,3-6 is rejected while 1-3,4-5,6 succeeds', () => {
  assert.throws(() => plan(pages, 'custom', null, 0, '1-3,3-6'), /overlap/i)
  const groups = plan(pages, 'custom', null, 0, '1-3,4-5,6')
  assert.deepEqual(
    groups.map((g) => g.length),
    [3, 2, 1]
  )
})
test('watermark PNG overlay and clean export both produce valid PDFs', async () => {
  // Minimal 1x1 transparent PNG
  const png = Uint8Array.from(
    atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
    (c) => c.charCodeAt(0)
  )
  const marked = await assemble({
    sources,
    groups: [[{ ...pages[0], turn: 90 }]],
    name: 'RHLIVERSE-proof',
    options: { ...defaults, mark: true, words: 'RHLIVERSE', number: true, angle: 15 },
    watermark: png,
  })
  const clean = await assemble({
    sources,
    groups: [[pages[0]]],
    name: 'Clean-proof',
    options: { ...defaults, mark: false, number: false },
    watermark: null,
  })
  const markedPdf = await PDFDocument.load(marked.bytes)
  const cleanPdf = await PDFDocument.load(clean.bytes)
  assert.equal(markedPdf.getPageCount(), 1)
  assert.equal(markedPdf.getPage(0).getRotation().angle, 90)
  assert.equal(markedPdf.getCreator(), 'PDFnex')
  assert.equal(cleanPdf.getPageCount(), 1)
  assert.ok(marked.bytes.length > clean.bytes.length)
})
