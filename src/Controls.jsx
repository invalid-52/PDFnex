import React, { useRef, useEffect } from 'react'
import { Download, X, SlidersHorizontal, Stamp, Hash, ShieldCheck } from 'lucide-react'
import { filename } from './plan'
export function Icon({ label, icon: Glyph, ...extra }) {
  return (
    <button className="icon" title={label} aria-label={label} {...extra}>
      <Glyph size={17} />
    </button>
  )
}
export function Modal({ title, close, children, big }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={big ? 'big' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close?.()
      }}
    >
      <div className="modalInside">
        <div className="row">
          <h3>{title}</h3>
          {close && <Icon label="Close" icon={X} onClick={close} />}
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Output({
  split,
  mode,
  setMode,
  chunk,
  setChunk,
  raw,
  setRaw,
  options,
  setOptions,
  name,
  setName,
  groups,
  reason,
  exportPDF,
  selected,
  total,
}) {
  const change = (patch) => setOptions((prev) => ({ ...prev, ...patch }))
  const zip = groups.length > 1
  const count = groups.reduce((a, b) => a + b.length, 0)
  return (
    <aside id="settings" className="output panel">
      <div className="row">
        <h3>Export settings</h3>
        <SlidersHorizontal size={18} />
      </div>
      {split && (
        <div className="splitMode">
          <label>
            Split method
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="pick">Extract selected pages</option>
              <option value="chunks">Every N pages</option>
              <option value="custom">Custom groups</option>
            </select>
          </label>
          {mode === 'pick' && (
            <p className="hint">
              {selected} of {total} pages selected for one PDF.
            </p>
          )}
          {mode === 'chunks' && (
            <label>
              Pages per PDF
              <input
                type="number"
                value={chunk}
                min={1}
                max={total}
                onChange={(e) => setChunk(e.target.value)}
              />
            </label>
          )}
          {mode === 'custom' && (
            <>
              <label>
                Page groups
                <input
                  value={raw}
                  placeholder="1-3, 4-5, 6"
                  maxLength={1024}
                  onChange={(e) => setRaw(e.target.value)}
                />
              </label>
              <p className="hint">Each comma starts a new PDF. Omitted pages stay out of the export.</p>
            </>
          )}
        </div>
      )}
      <label>
        File name
        <div className="nameField">
          <input
            maxLength={84}
            placeholder="PDFnex"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <span>{zip ? '.zip' : '.pdf'}</span>
        </div>
      </label>
      {name !== filename(name) && (
        <p className="hint">
          Saves as {filename(name)}
          {zip ? '.zip' : '.pdf'}
        </p>
      )}
      <div className="toggles">
        <label className="row">
          <Stamp size={17} /> Text watermark
          <input
            type="checkbox"
            checked={options.mark}
            onChange={(e) => change({ mark: e.target.checked })}
          />
        </label>
        {options.mark && (
          <div className="custom">
            <label>
              Watermark text
              <input
                value={options.words}
                placeholder="Your words"
                maxLength={65}
                onChange={(e) => change({ words: e.target.value })}
              />
            </label>
            <div className="pairs">
              <label>
                Typeface
                <select value={options.family} onChange={(e) => change({ family: e.target.value })}>
                  <option value="DM">Sans</option>
                  <option value="Instrument">Serif italic</option>
                  <option value="Plex">Mono</option>
                </select>
              </label>
              <label>
                Color
                <input
                  type="color"
                  value={options.color}
                  onChange={(e) => change({ color: e.target.value })}
                />
              </label>
            </div>
            {[
              ['alpha', 'Opacity', 5, 100, '%'],
              ['size', 'Width', 15, 92, '%'],
              ['angle', 'Angle', -90, 90, '°'],
            ].map(([key, label, min, max, unit]) => (
              <label className="range" key={key}>
                <span>
                  {label}{' '}
                  <b>
                    {options[key]}
                    {unit}
                  </b>
                </span>
                <input
                  type="range"
                  value={options[key]}
                  min={min}
                  max={max}
                  onChange={(e) => change({ [key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        )}
        <label className="row">
          <Hash size={17} /> Page numbers
          <input
            type="checkbox"
            checked={options.number}
            onChange={(e) => change({ number: e.target.checked })}
          />
        </label>
      </div>
      {reason ? (
        <p className="notice" aria-live="polite">
          {reason}
        </p>
      ) : (
        <div className="summary" aria-live="polite">
          {count}
          {count < total ? ' of ' + total + ' pages' : count === 1 ? ' page' : ' pages'} ·{' '}
          {groups.length} {zip ? 'PDFs in 1 ZIP' : 'PDF'}
        </div>
      )}
      <button className="btn primary export" disabled={!!reason} onClick={exportPDF}>
        <Download size={19} />
        {zip ? 'Download ZIP' : 'Download PDF'}
      </button>
      <p className="private">
        <ShieldCheck size={15} /> Processed on this device
      </p>
    </aside>
  )
}
