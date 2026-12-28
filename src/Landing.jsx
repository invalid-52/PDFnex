import React, { useEffect, useState, useRef } from 'react'
import {
  ArrowUpRight,
  Merge,
  Scissors,
  ArrowRight,
  ShieldCheck,
  Plus,
  Play,
  Check,
  Layers,
  MousePointer2,
  Download,
  Files,
  MoveRight,
} from 'lucide-react'
import { tools } from './tools'

const guides = [
  [
    'Choose your PDFs',
    'Drop in your files or open the sample project. You can work without an account.',
    Files,
  ],
  [
    'Arrange the pages',
    'Drag pages into order, select a range or find pages containing a word.',
    MousePointer2,
  ],
  [
    'Save your work',
    'Name your PDF and download it. Multiple outputs arrive together in one ZIP.',
    Download,
  ],
]
const faqs = [
  [
    'Where do my files go?',
    'PDFnex reads files in your browser. Document contents, names and search terms stay in this tab. Clear the workspace or reload to discard the session. Only the color theme is remembered.',
  ],
  [
    'Will the text in my PDF stay selectable?',
    'The export copies PDF pages directly, so existing selectable text and vector artwork stay intact in ordinary documents. Scanned images stay images. Search needs an existing text layer.',
  ],
  [
    'Can I split a PDF into several files at once?',
    'Yes. Choose Split PDF, then use “Every N pages” or “Custom groups”. For example, 1-3, 4-7, 8 creates three PDFs. The studio packages multiple files in a ZIP.',
  ],
  [
    'How large can my project be?',
    'You can combine up to 15 PDFs totaling 150 MB, or open a single PDF up to 100 MB directly in Split. Very large documents may need more memory than a phone can provide.',
  ],
  [
    'Which PDFs should I use?',
    'Use ordinary, unlocked PDFs. Password-protected files are unsupported. Editing can invalidate signatures and may affect forms, bookmarks, links or accessibility tags. Keep your original and review the exported copy.',
  ],
  [
    'Is there an automatic watermark?',
    'No. You decide whether to add a watermark or page numbers. You can also change the words, typeface, size, angle, color and opacity.',
  ],
]
function Art() {
  const art = useRef(null)
  function tilt(e) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = e.currentTarget.getBoundingClientRect()
    art.current.style.transform =
      'perspective(1000px) rotateY(' +
      ((e.clientX - r.left) / r.width - 0.5) * 13 +
      'deg) rotateX(' +
      (0.5 - (e.clientY - r.top) / r.height) * 10 +
      'deg)'
  }
  return (
    <div
      className="art"
      aria-hidden="true"
      onPointerMove={tilt}
      onPointerLeave={() => (art.current.style.transform = '')}
    >
      <div className="dots" />
      <svg className="trail" viewBox="0 0 620 525" fill="none">
        <path d="M116 158C-88 211 32 477 211 446C345 420 564 411 596 221C618 92 492 20 387 60C248 113 65 166 64 89C64 45 120 28 152 44" />
      </svg>
      <div className="floatArt">
        <div ref={art}>
          <img src="./images/forma.webp" fetchPriority="high" alt="" width="1328" height="1184" />
        </div>
      </div>
      <span className="artBadge cut">
        <Scissors size={29} strokeWidth={1.9} />
      </span>
      <span className="artBadge stack">
        <Layers size={29} strokeWidth={1.9} />
      </span>
    </div>
  )
}

function MiniArt({ id }) {
  return (
    <div aria-hidden="true" className={'miniArt ' + id}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i}>
          <i />
          <i />
          <i />
        </span>
      ))}
      {id === 'split' && (
        <em>
          <Scissors size={21} />
        </em>
      )}
      {id === 'watermark' && <b>Aa</b>}
      {id === 'organize' && <MousePointer2 fill="white" strokeWidth={1.4} />}
    </div>
  )
}
function How({ hasDocs, startSample }) {
  const [index, set] = useState(0)
  return (
    <section className="how" id="how">
      <div className="container howInner">
        <div className="guide">
          <h2>
            How it <i>works.</i>
          </h2>
          {guides.map(([title, desc], i) => (
            <button
              aria-expanded={i === index}
              className={i === index ? 'selected' : ''}
              onClick={() => set(i)}
              key={title}
            >
              <span className="mono">0{i + 1}</span>
              <span>
                {title}
                {i === index && <small>{desc}</small>}
              </span>
              <ArrowRight size={19} />
            </button>
          ))}
          <button className="try" onClick={startSample}>
            <Play size={14} fill="currentColor" />
            {hasDocs ? 'Return to your project' : 'Try with sample files'}
          </button>
        </div>
        <div aria-hidden="true" className={'demo stage' + index}>
          <div className="demoFrame">
            <div className="demoTop">
              <span />
              <span />
              <span />
            </div>
            <div className="demoRow">
              {['Forma', 'Linea', 'Studio'].map((w, i) => (
                <div className={'cover c' + i} key={w}>
                  <b>{w}</b>
                  <div />
                  <span>PDFnex &nbsp; / &nbsp; 0{i + 1}</span>
                </div>
              ))}
            </div>
            <div className="demoBottom" key={index}>
              {index === 0 ? (
                <>
                  <Plus size={17} /> Add PDFs
                </>
              ) : index === 1 ? (
                <>
                  <MoveRight size={17} /> Move page
                </>
              ) : (
                <>
                  <Download size={17} /> Collection.pdf
                </>
              )}
            </div>
          </div>
          {index !== 2 && (
            <MousePointer2
              className="demoMouse"
              size={48}
              fill="white"
              color="#161616"
              strokeWidth={1.25}
            />
          )}
        </div>
      </div>
    </section>
  )
}
export default function Landing({ startSample, hasDocs }) {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) e.target.classList.add('seen')
      })
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return (
    <main className="landing">
      <section className="container hero">
        <div className="intro">
          <div className="eyebrow mono">
            <span />
            PDF MERGER &amp; SPLITTER
          </div>
          <h1>
            Every page
            <br />
            <i>in its place.</i>
          </h1>
          <p>Merge, split and organize your PDFs with live page previews. Right in your browser.</p>
          <div className="ctas">
            <a className="btn primary" href="#merge">
              <Merge className="mergeIcon" size={20} />
              Merge PDFs
            </a>
            <a className="btn outline" href="#split">
              <Scissors size={20} />
              Split PDF
            </a>
          </div>
          <div className="proof">
            <span>
              <ShieldCheck size={17} /> Files stay on your device
            </span>
            <b />
            <button onClick={startSample}>
              {hasDocs ? 'Resume project' : 'Try a sample'} <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
        <Art />
      </section>
      <section id="tools" className="container toolkit">
        <div className="sectionTop">
          <h2>PDF tools</h2>
          <span>
            <Check size={16} /> Free to use <b /> No sign-up
          </span>
        </div>
        <div className="toolGrid">
          {tools.map((t) => (
            <a href={'#' + t.id} key={t.id} className="toolCard">
              <MiniArt id={t.id} />
              <ArrowUpRight className="up" size={21} />
              <h3>{t.name}</h3>
              <p>{t.description}</p>
            </a>
          ))}
        </div>
      </section>
      <div className="reveal">
        <How hasDocs={hasDocs} startSample={startSample} />
      </div>
      <section id="faq" className="container faq reveal">
        <h2>
          Common
          <br /> <i>questions.</i>
        </h2>
        <div>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  )
}
