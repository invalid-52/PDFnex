import React, { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { markBox } from './plan'
pdfjs.GlobalWorkerOptions.workerSrc = worker

const base = new URL('./pdfjs/', document.baseURI).href
let sequence = 0
export const uid = () => ++sequence

export async function openFile(file) {
  const data = new Uint8Array(await file.arrayBuffer())
  if (!new TextDecoder().decode(data.subarray(0, 1024)).includes('%PDF-'))
    throw Error(file.name + ' does not contain a PDF header.')
  const task = pdfjs.getDocument({
    data,
    cMapUrl: base + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: base + 'standard_fonts/',
    wasmUrl: base + 'wasm/',
    iccUrl: base + 'iccs/',
    isEvalSupported: false,
    enableXfa: false,
  })
  try {
    const pdf = await task.promise
    if (!pdf.numPages) throw Error('Empty')
    const meta = await pdf.getMetadata()
    if (meta.info.EncryptFilterName) throw Error('Encrypted')
    await pdf.getPage(1)
    return { id: uid(), file, pdf }
  } catch (e) {
    await task.destroy().catch(() => {})
    if (e.name === 'PasswordException' || e.message === 'Encrypted')
      throw Error(file.name + ' is locked. Choose an unlocked copy.')
    throw Error('Cannot read ' + file.name + '. Choose a valid PDF.')
  }
}

export async function sampleFiles(split) {
  const names = split ? ['Collection'] : ['Forma', 'Linea', 'Studio']
  return Promise.all(
    names.map(async (n) => {
      const res = await fetch('./samples/' + n + '.pdf')
      if (!res.ok) throw Error('The samples could not load. Choose a local PDF instead.')
      return new File([await res.blob()], n + '.pdf', { type: 'application/pdf' })
    })
  )
}

// Render just the custom lettering, so it can use browser fonts and scripts.
export function lettering(options) {
  if (!options.mark || !options.words.trim()) return null
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const font =
    (options.family === 'Instrument' ? 'italic 400 ' : options.family === 'Plex' ? '500 ' : '750 ') +
    '180px ' +
    options.family +
    ', sans-serif'
  const text = options.words.trim()
  ctx.font = font
  const measure = ctx.measureText(text)
  const width = measure.actualBoundingBoxLeft + measure.actualBoundingBoxRight
  const scale = Math.min(1, 2800 / (width + 80))
  canvas.width = Math.ceil((width + 80) * scale)
  canvas.height = Math.ceil(
    (measure.actualBoundingBoxAscent + measure.actualBoundingBoxDescent + 56) * scale
  )
  ctx.scale(scale, scale)
  ctx.font = font
  ctx.fillStyle = options.color
  ctx.fillText(text, 40 + measure.actualBoundingBoxLeft, 28 + measure.actualBoundingBoxAscent)
  return { url: canvas.toDataURL('image/png'), aspect: canvas.width / canvas.height }
}

export default function Preview({ doc, page, options, stamp, number, large = false }) {
  const holder = useRef(null)
  const [visible, setVisible] = useState(large)
  const [image, setImage] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (large) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '250px',
    })
    observer.observe(holder.current)
    return () => observer.disconnect()
  }, [large])
  useEffect(() => {
    let stopped = false,
      task
    setFailed(false)
    setImage(null)
    if (!visible) return
    async function draw() {
      try {
        const p = await doc.pdf.getPage(page.index + 1)
        if (stopped) return
        const rotation = (p.rotate + page.turn) % 360
        const raw = p.getViewport({ scale: 1, rotation })
        const scale = (large ? 1600 : 420) / Math.max(raw.width, raw.height)
        const viewport = p.getViewport({ scale, rotation })
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(viewport.width))
        c.height = Math.max(1, Math.round(viewport.height))
        task = p.render({ canvas: c, viewport })
        await task.promise
        if (!stopped) setImage({ url: c.toDataURL('image/png'), w: c.width, h: c.height })
      } catch {
        if (!stopped) setFailed(true)
      }
    }
    draw()
    return () => {
      stopped = true
      task?.cancel()
    }
  }, [doc, page.index, page.turn, large, visible])
  const w = image?.w,
    h = image?.h
  return (
    <div className="preview" ref={holder}>
      {image ? (
        <div
          className="sheet"
          style={{ aspectRatio: w + '/' + h, width: 'min(100%, ' + (w / h) * 100 + 'cqh)' }}
        >
          <img src={image.url} alt="" draggable="false" />
          {stamp && (
            <img
              className="stamp"
              src={stamp.url}
              alt=""
              style={{
                opacity: options.alpha / 100,
                transform: 'translate(-50%,-50%) rotate(' + options.angle + 'deg)',
                width: (markBox(w, h, stamp.aspect, options).width / w) * 100 + '%',
              }}
              draggable="false"
            />
          )}
          {options.number && number != null && (
            <span className="folio" style={{ fontSize: 2.4 * Math.min(1, h / w) + 'cqw' }}>
              {number}
            </span>
          )}
        </div>
      ) : failed ? (
        <small>Preview unavailable</small>
      ) : (
        <span className="spinner" />
      )}
    </div>
  )
}
