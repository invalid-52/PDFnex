import React, { useEffect, useState, useRef, useMemo } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  GripVertical,
  LoaderCircle,
  Plus,
  Redo2,
  RotateCw,
  Search,
  ShieldCheck,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  Play,
  Share2,
  AlertCircle,
} from 'lucide-react'
import { tools } from './tools'
import Preview, { openFile, lettering, sampleFiles, uid } from './preview'
import { Icon, Modal, Output } from './Controls'
import { defaults, plan, move, validateBatch, ranges } from './plan'
import { usePageMotion } from './usePageMotion'
import './studio.css'

function TabBar({ tool }) {
  return (
    <nav className="tabBar" aria-label="PDF tools">
      {tools.map((t) => (
        <a key={t.id} href={'#' + t.id} aria-current={tool.id === t.id ? 'page' : undefined}>
          <t.icon size={17} />
          <span>{t.id === 'organize' ? 'Organize' : t.name}</span>
        </a>
      ))}
    </nav>
  )
}
function Empty({ tool, browse, sample, dragging }) {
  return (
    <section className="empty">
      <h1>
        {tool.name}
        <i>.</i>
      </h1>
      <p>{tool.hint}</p>
      <div className={'drop panel' + (dragging ? ' hovering' : '')} onClick={browse}>
        <div className="folder" aria-hidden="true">
          <span />
          <span />
          <b>
            <Plus size={30} />
          </b>
        </div>
        <h2>
          {dragging ? 'Release to open' : 'Drop ' + (tool.id === 'split' ? 'a PDF' : 'PDFs') + ' here'}
        </h2>
        <p>
          {tool.id === 'split'
            ? 'One unlocked PDF up to 100 MB'
            : 'Up to 15 unlocked PDFs · 150 MB total'}
        </p>
        <button className="btn primary">
          <Upload size={18} /> Choose {tool.id === 'split' ? 'PDF' : 'PDFs'}
        </button>
      </div>
      <div className="emptyNote">
        <span>
          <ShieldCheck size={16} /> Your files stay on this device
        </span>
        <button className="try" onClick={sample}>
          <Play size={13} fill="currentColor" />
          Try a sample
        </button>
      </div>
    </section>
  )
}

const sizes = (bytes) =>
  bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB'
const toPages = (d) =>
  Array.from({ length: d.pdf.numPages }, (_, index) => ({ id: uid(), doc: d.id, index, turn: 0 }))
const choose = (arr) => new Set(arr.map((p) => p.id))
const rotate = (p) => ({ ...p, turn: (p.turn + 90) % 360 })
function save(url, name) {
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export default function Studio({ tool, active, session, setSession, help, setHelp }) {
  const split = tool.id === 'split'
  const docs = session.documents
  const [pages, setPages] = useState([])
  const { grid, capture } = usePageMotion(pages)
  const [undo, setUndo] = useState([]),
    [redo, setRedo] = useState([])
  const [picked, pick] = useState(new Set())
  const [mode, setMode] = useState('pick'),
    [chunk, setChunk] = useState(1),
    [raw, setRaw] = useState('')
  const [error, setError] = useState(''),
    [message, setMessage] = useState('')
  const [busy, setBusy] = useState(null),
    [result, setResult] = useState(null)
  const [dragging, drag] = useState(false),
    [dragover, over] = useState('')
  const [modal, show] = useState(''),
    [focus, focusPage] = useState(0)
  const [name, rename] = useState(undefined),
    [options, configure] = useState({ ...defaults, mark: tool.id === 'watermark' })
  const [filter, setFilter] = useState('range'),
    [query, setQuery] = useState('')
  const [fonts, fontsReady] = useState(false)
  const [fresh, setFresh] = useState(new Set())
  const fileInput = useRef(null),
    last = useRef(null),
    worker = useRef(null),
    cancel = useRef(false),
    lock = useRef(false),
    dragged = useRef(null)
  const stamp = useMemo(
    () => lettering(options),
    [options.words, options.family, options.color, options.mark, fonts]
  )
  const selected = useMemo(
    () => new Set(pages.filter((p) => picked.has(p.id)).map((p) => p.id)),
    [pages, picked]
  )
  const sources = useMemo(
    () =>
      Array.from(new Set(pages.map((p) => p.doc)))
        .map((id) => docs.find((d) => d.id === id))
        .filter(Boolean),
    [docs, pages]
  )
  const source = (id) => docs.find((d) => d.id === id)
  const pickMode = split && mode === 'pick'
  const suggest = {
    merge: 'Merged',
    split: 'Extracted',
    organize: 'Organized',
    watermark: 'Watermarked',
  }[tool.id]
  let groups = [],
    reason = ''
  try {
    groups = plan(pages, split ? mode : 'all', selected, chunk, raw)
  } catch (e) {
    reason = e.message
  }
  if (tool.id === 'merge' && sources.length < 2)
    reason = 'Add a second PDF to merge, or use Organize for one document.'
  if (options.mark && !stamp) reason = 'Enter your watermark text or switch it off.'
  const numbering = new Map(),
    groupIds = new Map()
  groups.forEach((g, k) =>
    g.forEach((p, i) => {
      numbering.set(p.id, i + 1)
      groupIds.set(p.id, k + 1)
    })
  )

  function clearMessages() {
    setMessage('')
    setError('')
  }
  function commit(next) {
    if (!next.length) {
      setError('Keep one page, or choose Clear to start over.')
      return
    }
    if (next === pages) return
    capture()
    setUndo((u) => [...u.slice(-29), pages])
    setRedo([])
    setPages(next)
    last.current = null
    clearMessages()
  }
  function history(back) {
    const stack = back ? undo : redo
    if (!stack.length) return
    capture()
    if (back) {
      setUndo(stack.slice(0, -1))
      setRedo([...redo, pages])
    } else {
      setRedo(stack.slice(0, -1))
      setUndo([...undo, pages])
    }
    setPages(stack.at(-1))
    pick(new Set())
    last.current = null
    clearMessages()
  }
  function discard(id) {
    if (id !== undefined && sources.length > 1) {
      const next = pages.filter((p) => p.doc !== id)
      setPages(next)
      const keep = sources.filter((d) => d.id !== id)
      for (const d of docs) if (!keep.includes(d)) d.pdf.destroy()
      setSession((s) => ({ ...s, documents: keep }))
    } else {
      for (const d of docs) d.pdf.destroy()
      setSession((s) => ({ ...s, documents: [], sample: false }))
      setPages([])
      setMode('pick')
      setChunk(1)
      setRaw('')
      rename(undefined)
      setQuery('')
      setFilter('range')
      configure({ ...defaults, mark: tool.id === 'watermark' })
    }
    setUndo([])
    setRedo([])
    show('')
    pick(new Set())
    last.current = null
    clearMessages()
  }
  function moveFile(from, to) {
    const next = move(sources, from, to)
    if (next !== sources) commit(next.flatMap((d) => pages.filter((p) => p.doc === d.id)))
  }
  async function add(input) {
    if (lock.current) return
    lock.current = true
    clearMessages()
    const added = []
    try {
      setBusy({ title: 'Opening PDFs' })
      const files = input === 'sample' ? await sampleFiles(split) : Array.from(input)
      const single = split && docs.length === 0
      validateBatch(files, sources, single)
      for (const [i, file] of files.entries()) {
        setBusy({
          title: 'Opening PDFs',
          text: i + 1 + ' of ' + files.length,
          progress: i / files.length,
        })
        added.push(await openFile(file))
      }
      const next = added.flatMap(toPages)
      if (undo.length || redo.length) setMessage('New files added. Page edit history has been reset.')
      for (const d of docs) if (!sources.includes(d)) d.pdf.destroy()
      setSession((s) => ({ ...s, documents: [...sources, ...added], sample: false }))
      setPages([...pages, ...next])
      setUndo([])
      setRedo([])
      last.current = null
      if (input === 'sample') setMessage('Sample project opened. Choose Text to find “curve”.')
    } catch (e) {
      added.forEach((d) => d.pdf.destroy())
      setError(e.message || 'Choose a different PDF.')
      setSession((s) => ({ ...s, sample: false }))
    } finally {
      setBusy(null)
      lock.current = false
    }
  }

  function toggle(i, shift) {
    const next = new Set(selected)
    if (shift && last.current !== null) {
      const a = Math.min(i, last.current),
        b = Math.max(i, last.current)
      for (const p of pages.slice(a, b + 1)) next.add(p.id)
    } else if (next.has(pages[i].id)) next.delete(pages[i].id)
    else next.add(pages[i].id)
    last.current = i
    pick(next)
    clearMessages()
  }
  function selectGroup(arr) {
    pick(choose(arr))
    last.current = null
    clearMessages()
  }
  async function find(e) {
    e.preventDefault()
    if (!query.trim() || lock.current) return
    clearMessages()
    if (filter === 'range') {
      try {
        selectGroup(ranges(query, pages).flat())
      } catch (e) {
        setError(e.message)
      }
      return
    }
    lock.current = true
    cancel.current = false
    const matches = []
    try {
      for (const [i, p] of pages.entries()) {
        setBusy({
          title: 'Searching pages',
          text: i + 1 + ' of ' + pages.length,
          progress: i / pages.length,
          canCancel: true,
        })
        const sheet = await source(p.doc).pdf.getPage(p.index + 1)
        const content = await sheet.getTextContent()
        if (cancel.current) return
        const text = content.items
          .map((item) => item.str || '')
          .join(' ')
          .replace(/\s+/g, ' ')
          .toLowerCase()
        if (text.includes(query.toLowerCase().trim())) matches.push(p)
      }
      selectGroup(matches)
      setMessage(
        matches.length
          ? matches.length + ' matching ' + (matches.length === 1 ? 'page' : 'pages') + ' selected.'
          : 'No match. Scans need a text layer for search.'
      )
    } catch {
      setError('Could not search this PDF. Try selecting a range.')
    } finally {
      lock.current = false
      setBusy(null)
    }
  }
  function stop() {
    cancel.current = true
    if (worker.current) {
      worker.current.terminate()
      worker.current = null
      lock.current = false
      setBusy(null)
    }
  }
  async function exportPDF() {
    if (reason || lock.current) return
    clearMessages()
    lock.current = true
    cancel.current = false
    const finish = () => {
      worker.current?.terminate()
      worker.current = null
      lock.current = false
      setBusy(null)
    }
    try {
      setBusy({ title: 'Preparing export', canCancel: true })
      const w = new Worker(new URL('./export.worker.js', import.meta.url), { type: 'module' })
      worker.current = w
      w.onerror = () => {
        finish()
        setError('Could not start the export. Try reloading with a smaller file.')
      }
      w.onmessage = ({ data }) => {
        if (data.error) {
          finish()
          setError(data.error)
          return
        }
        if (!data.bytes) {
          setBusy({
            title: data.done === data.total ? 'Finalizing download' : 'Copying pages',
            text: data.done + ' of ' + data.total + ' pages',
            progress: data.done / data.total,
            canCancel: true,
          })
          return
        }
        finish()
        const file = new File([data.bytes], data.filename, { type: data.type })
        const url = URL.createObjectURL(file)
        setResult({ file, url })
        save(url, file.name)
      }
      const watermark = stamp
        ? Uint8Array.from(atob(stamp.url.split(',')[1]), (c) => c.charCodeAt(0))
        : null
      w.postMessage({
        sources: sources.map(({ id, file }) => ({ id, file })),
        groups,
        options,
        name: name ?? suggest,
        watermark,
      })
    } catch {
      finish()
      setError('Export failed. Check your files and try again.')
    }
  }
  async function share() {
    try {
      await navigator.share({ files: [result.file], title: result.file.name })
    } catch (e) {
      if (e.name !== 'AbortError') {
        setResult(null)
        setError('Sharing is unavailable. Use the downloaded file instead.')
      }
    }
  }

  useEffect(() => {
    if (session.sample && !docs.length) add('sample')
    Promise.allSettled(
      ['750 22px DM', 'italic 400 22px Instrument', '500 22px Plex'].map((f) => document.fonts.load(f))
    ).then(() => fontsReady(true))
    return () => {
      worker.current?.terminate()
    }
  }, [])
  useEffect(() => {
    // Visiting an empty Watermark tab must not stamp a later Merge or Split import.
    if (!docs.length || tool.id === 'watermark')
      configure((o) => ({ ...o, mark: tool.id === 'watermark' }))
    clearMessages()
    show('')
    setResult(null)
  }, [tool.id])
  useEffect(() => {
    if (!fresh.size) return
    const timer = setTimeout(() => setFresh(new Set()), 700)
    return () => clearTimeout(timer)
  }, [fresh])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 5500)
    return () => clearTimeout(timer)
  }, [message])
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url)
    },
    [result]
  )
  useEffect(() => {
    if (!active) return
    function key(e) {
      if (busy || help || modal || result || e.target.closest('input,textarea,select,[contenteditable]'))
        return
      const mod = e.ctrlKey || e.metaKey
      if (e.key === '?') {
        setHelp(true)
        return
      }
      if (!pages.length) return
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        history(!e.shiftKey)
      }
      if (showPicker && mod && e.key.toLowerCase() === 'a') {
        e.preventDefault()
        selectGroup(selected.size === pages.length ? [] : pages)
      }
      if (e.key === 'Escape') {
        // Don't let this same keypress cancel the newly opened native dialog.
        e.preventDefault()
        show('clear')
      }
      if (e.code === 'Space' && !e.repeat && !e.target.closest('button,a,summary')) {
        e.preventDefault()
        exportPDF()
      }
    }
    function drop(e) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      drag(e.type === 'dragover')
      if (e.type === 'drop' && !modal && !help && !result) add(e.dataTransfer.files)
    }
    function leave(e) {
      if (!e.relatedTarget) drag(false)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('dragover', drop)
    window.addEventListener('drop', drop)
    window.addEventListener('dragleave', leave)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('dragover', drop)
      window.removeEventListener('drop', drop)
      window.removeEventListener('dragleave', leave)
    }
  })

  function draggable(kind, index) {
    const key = kind + index
    return {
      draggable: true,
      'data-over': dragover === key,
      onDragStart: (e) => {
        dragged.current = { kind, index }
        e.dataTransfer.setData('text/plain', key)
        e.dataTransfer.effectAllowed = 'move'
      },
      onDragOver: (e) => {
        if (dragged.current?.kind === kind) {
          e.preventDefault()
          over(key)
        }
      },
      onDragEnd: () => {
        over('')
        dragged.current = null
      },
      onDrop: (e) => {
        if (dragged.current?.kind !== kind) return
        e.preventDefault()
        const from = dragged.current.index
        if (kind === 'file') moveFile(from, index)
        else commit(move(pages, from, index))
        over('')
        dragged.current = null
      },
    }
  }
  function preview(i, large = false) {
    const page = pages[i]
    return (
      <Preview
        doc={source(page.doc)}
        page={page}
        options={options}
        stamp={stamp}
        number={numbering.get(page.id)}
        large={large}
      />
    )
  }
  function browse() {
    fileInput.current.click()
  }
  const showPicker = !split || pickMode
  const current = pages[focus]
  return (
    <main className="studio container">
      <TabBar tool={tool} />
      <input
        ref={fileInput}
        aria-label="PDF files"
        hidden
        type="file"
        accept=".pdf,application/pdf"
        multiple={!split || !!docs.length}
        onChange={(e) => {
          if (e.target.files.length) add(e.target.files)
          e.target.value = ''
        }}
      />
      {!pages.length ? (
        <Empty tool={tool} browse={browse} sample={() => add('sample')} dragging={dragging} />
      ) : (
        <>
          <div className="row workTitle">
            <div>
              <h1>
                {tool.name}
                <i>.</i>
              </h1>
              <p>
                {sources.length} {sources.length === 1 ? 'file' : 'files'} · {pages.length}{' '}
                {pages.length === 1 ? 'page' : 'pages'} ·{' '}
                {sizes(sources.reduce((a, b) => a + b.file.size, 0))}
              </p>
            </div>
            <div className="actions">
              <Icon label="Undo" icon={Undo2} disabled={!undo.length} onClick={() => history(true)} />
              <Icon label="Redo" icon={Redo2} disabled={!redo.length} onClick={() => history(false)} />
              <button className="clear" onClick={() => show('clear')}>
                Clear
              </button>
              {!split && (
                <button className="btn smallBtn black" onClick={browse}>
                  <Plus size={17} /> Add PDFs
                </button>
              )}
            </div>
          </div>
          <div className="workGrid">
            <section className="canvas">
              <button
                className="jump"
                onClick={() => document.getElementById('settings').scrollIntoView({ block: 'start' })}
              >
                {split ? 'Choose split method' : 'Go to export settings'} <ArrowRight size={15} />
              </button>
              {sources.length > 0 && (
                <div className="sources panel">
                  {sources.map((d, i) => (
                    <div className="source" key={d.id} {...draggable('file', i)}>
                      <GripVertical size={16} />
                      <span className="swatch" style={{ '--doc': docs.indexOf(d) % 5 }} />
                      <b title={d.file.name}>{d.file.name}</b>
                      <span className="pageCount">{pages.filter((p) => p.doc === d.id).length} pp.</span>
                      {sources.length > 1 && (
                        <>
                          <Icon
                            icon={ArrowLeft}
                            label={'Move file ' + (i + 1) + ' earlier'}
                            disabled={!i}
                            onClick={() => moveFile(i, i - 1)}
                          />
                          <Icon
                            icon={ArrowRight}
                            label={'Move file ' + (i + 1) + ' later'}
                            disabled={i === sources.length - 1}
                            onClick={() => moveFile(i, i + 1)}
                          />
                        </>
                      )}
                      <Icon
                        label={'Remove ' + d.file.name}
                        icon={X}
                        onClick={() => show(sources.length === 1 ? 'clear' : d.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="row pagesHeading">
                <h3>Pages</h3>
                <span>{showPicker ? selected.size + ' selected' : 'Grouped by position'}</span>
              </div>
              {showPicker && (
                <>
                  <div className="selectRow">
                    <div className="selects">
                      {['All', 'None', 'Odd', 'Even', 'Invert'].map((t, i) => (
                        <button
                          key={t}
                          onClick={() =>
                            selectGroup(
                              pages.filter(
                                (p, j) => [true, false, j % 2 === 0, j % 2 !== 0, !selected.has(p.id)][i]
                              )
                            )
                          }
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <form className="search" onSubmit={find}>
                      <select
                        aria-label="Select by"
                        value={filter}
                        onChange={(e) => {
                          setFilter(e.target.value)
                          setQuery('')
                        }}
                      >
                        <option value="range">Range</option>
                        <option value="text">Text</option>
                      </select>
                      <input
                        aria-label="Page range or search words"
                        maxLength="512"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={filter === 'range' ? '1-3, 5' : 'Find words'}
                      />
                      <Icon
                        type="submit"
                        icon={filter === 'range' ? ArrowRight : Search}
                        label="Select matching pages"
                        disabled={!query.trim()}
                      />
                    </form>
                  </div>
                  {!!selected.size && (
                    <div className="bulk">
                      <button
                        onClick={() => commit(pages.map((p) => (selected.has(p.id) ? rotate(p) : p)))}
                      >
                        <RotateCw size={15} /> Rotate
                      </button>
                      <button
                        onClick={() => {
                          const copies = []
                          const next = pages.flatMap((p) => {
                            if (!selected.has(p.id)) return [p]
                            const copy = { ...p, id: uid() }
                            copies.push(copy.id)
                            return [p, copy]
                          })
                          setFresh(new Set(copies))
                          commit(next)
                        }}
                      >
                        <Copy size={15} /> Duplicate
                      </button>
                      <button
                        onClick={() => {
                          commit(pages.filter((p) => !selected.has(p.id)))
                          requestAnimationFrame(() =>
                            grid.current?.querySelector('.selectPage')?.focus()
                          )
                        }}
                      >
                        <Trash2 size={15} /> Remove
                      </button>
                    </div>
                  )}
                </>
              )}
              <p className="hint">
                {showPicker
                  ? (split
                      ? 'Select pages to extract. '
                      : 'Export includes every page. Select pages to edit. ') +
                    'Shift-click for a range.'
                  : 'Move pages to change the groups. Page numbering restarts in each file.'}
              </p>
              <div className="thumbGrid" ref={grid}>
                {pages.map((page, i) => (
                  <article
                    data-page={page.id}
                    data-fresh={fresh.has(page.id) ? 'true' : undefined}
                    className={'pageTile panel' + (showPicker && selected.has(page.id) ? ' chosen' : '')}
                    key={page.id}
                    {...draggable('page', i)}
                  >
                    <button
                      className="selectPage"
                      aria-label={(showPicker ? 'Select' : 'Preview') + ' page ' + (i + 1)}
                      aria-pressed={showPicker ? selected.has(page.id) : undefined}
                      onClick={(e) => {
                        if (showPicker) toggle(i, e.shiftKey)
                        else {
                          focusPage(i)
                          show('preview')
                        }
                      }}
                    >
                      {preview(i)}
                      {!showPicker && (
                        <span className="groupFlag">
                          {groupIds.has(page.id) ? 'PDF ' + groupIds.get(page.id) : 'Excluded'}
                        </span>
                      )}
                      {showPicker && (
                        <span className="tick">{selected.has(page.id) && <Check size={14} />}</span>
                      )}
                    </button>
                    <div className="row info">
                      <b>
                        <span
                          className="swatch"
                          style={{ '--doc': docs.indexOf(source(page.doc)) % 5 }}
                        />
                        {i + 1}
                      </b>
                      <span title={source(page.doc).file.name}>
                        {source(page.doc).file.name} · {page.index + 1}
                      </span>
                    </div>
                    <div className="pageActions">
                      <Icon
                        label={'Move page ' + (i + 1) + ' earlier'}
                        icon={ChevronLeft}
                        disabled={!i}
                        onClick={(e) => {
                          const row = e.currentTarget.parentElement
                          commit(move(pages, i, i - 1))
                          if (i === 1) requestAnimationFrame(() => row?.lastElementChild?.focus())
                        }}
                      />
                      <Icon
                        label={'Rotate page ' + (i + 1)}
                        icon={RotateCw}
                        onClick={() => commit(pages.map((p) => (p === page ? rotate(p) : p)))}
                      />
                      <Icon
                        label={'Enlarge page ' + (i + 1)}
                        icon={ZoomIn}
                        onClick={() => {
                          focusPage(i)
                          show('preview')
                        }}
                      />
                      <Icon
                        label={'Move page ' + (i + 1) + ' later'}
                        icon={ChevronRight}
                        disabled={i === pages.length - 1}
                        onClick={(e) => {
                          const row = e.currentTarget.parentElement
                          commit(move(pages, i, i + 1))
                          if (i === pages.length - 2)
                            requestAnimationFrame(() => row?.firstElementChild?.focus())
                        }}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <Output
              {...{
                split,
                mode,
                setMode,
                chunk,
                setChunk,
                raw,
                setRaw,
                options,
                setOptions: configure,
                name: name ?? suggest,
                setName: rename,
                groups,
                reason,
                exportPDF,
                selected: selected.size,
                total: pages.length,
              }}
            />
          </div>
          {dragging && <div className="dropOverlay">Drop to add PDFs</div>}
        </>
      )}
      {(error || message) && (
        <div className={'toast ' + (error ? 'error' : '')} role={error ? 'alert' : 'status'}>
          {error ? <AlertCircle size={18} /> : <Check size={18} />}
          <span>{error || message}</span>
          <Icon label="Dismiss" icon={X} onClick={clearMessages} />
        </div>
      )}
      {active && busy && (
        <Modal title={busy.title}>
          <div className="status">
            <LoaderCircle className="spinner" size={32} />
            {busy.text}
            <progress max="1" value={busy.progress} />
            {busy.canCancel && (
              <button className="btn smallBtn outline" onClick={stop}>
                Cancel
              </button>
            )}
          </div>
        </Modal>
      )}
      {active && result && (
        <Modal title="Your file is ready" close={() => setResult(null)}>
          <div className="done">
            <FileText size={34} />
            <b>{result.file.name}</b>
            <p>{sizes(result.file.size)} · Download requested</p>
          </div>
          <div className="actions">
            <button className="btn primary smallBtn" onClick={() => save(result.url, result.file.name)}>
              <Download size={16} /> Download again
            </button>
            {navigator.canShare?.({ files: [result.file] }) && (
              <button className="btn outline smallBtn" onClick={share}>
                <Share2 size={16} /> Share
              </button>
            )}
          </div>
          <button className="try" onClick={() => setResult(null)}>
            Keep editing <ArrowRight size={16} />
          </button>
        </Modal>
      )}
      {active && help && (
        <Modal title="Keyboard shortcuts" close={() => setHelp(false)}>
          <div className="shortcuts">
            {[
              ['Shift + click', 'Select a range'],
              ['Ctrl / ⌘ + A', 'Toggle all pages'],
              ['Ctrl / ⌘ + Z', 'Undo page edit'],
              ['Add Shift', 'Redo page edit'],
              ['Space', 'Export when ready'],
              ['Esc', 'Close or confirm clear'],
              ['?', 'Show shortcuts'],
            ].map(([key, value]) => (
              <div className="row" key={key}>
                <kbd>{key}</kbd>
                {value}
              </div>
            ))}
          </div>
        </Modal>
      )}
      {active && (modal === 'clear' || typeof modal === 'number') && (
        <Modal
          title={modal === 'clear' ? 'Clear this project?' : 'Remove this PDF?'}
          close={() => show('')}
        >
          <p>
            {modal === 'clear'
              ? 'This clears all files and edits in this tab. Your originals stay on your device.'
              : 'This removes ' + source(modal)?.file.name + ' and resets undo history.'}
          </p>
          <div className="actions">
            <button className="btn smallBtn outline" onClick={() => show('')}>
              Cancel
            </button>
            <button
              className="btn smallBtn primary"
              onClick={() => discard(modal === 'clear' ? undefined : modal)}
            >
              {modal === 'clear' ? 'Clear project' : 'Remove file'}
            </button>
          </div>
        </Modal>
      )}
      {active && modal === 'preview' && current && (
        <Modal big title={'Page ' + (focus + 1) + ' of ' + pages.length} close={() => show('')}>
          <div className="largePreview">{preview(focus, true)}</div>
          <div className="row">
            <Icon
              label="Previous"
              icon={ChevronLeft}
              disabled={focus === 0}
              onClick={() => focusPage(focus - 1)}
            />
            <span title={source(current.doc).file.name}>{source(current.doc).file.name}</span>
            <Icon
              label="Next"
              icon={ChevronRight}
              disabled={focus === pages.length - 1}
              onClick={() => focusPage(focus + 1)}
            />
          </div>
        </Modal>
      )}
    </main>
  )
}
