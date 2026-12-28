import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
  ArrowUp,
  ArrowLeft,
  Keyboard,
} from 'lucide-react'
import { tools, findTool } from './tools'
import Landing from './Landing'
import './styles.css'

const Studio = lazy(() => import('./Studio'))
const hash = () => location.hash.slice(1)
function themeChoice() {
  try {
    return localStorage.getItem('pdfnex.theme') === 'dark'
  } catch {
    return false
  }
}
function Brand() {
  return (
    <a className="brand" href="#home" aria-label="PDFnex home">
      <img src="./mark.svg" alt="" />
      PDFnex
    </a>
  )
}

function Header({ inStudio, session, dark, toggle, help }) {
  const [menu, show] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !ref.current?.contains(e.target)))
        show(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])
  return (
    <header id="home">
      <div
        className="container topbar"
        onClick={(e) => {
          if (e.target.closest('a')) show(false)
        }}
      >
        <Brand />
        {!inStudio && (
          <nav className="navlinks">
            <button onClick={() => show(!menu)} aria-expanded={menu} ref={ref}>
              Tools <ChevronDown size={15} />
            </button>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            {menu && (
              <div className="flyout" onPointerDown={(e) => e.stopPropagation()}>
                {tools.map((t) => (
                  <a key={t.id} href={'#' + t.id}>
                    <t.icon size={18} />
                    {t.name}
                  </a>
                ))}
              </div>
            )}
          </nav>
        )}
        <div className="topEnd">
          {inStudio && (
            <button
              className="icon desktopOnly"
              title="Keyboard shortcuts"
              aria-label="Keyboard shortcuts"
              onClick={help}
            >
              <Keyboard size={20} />
            </button>
          )}
          <button className="icon theme" onClick={toggle} aria-label={dark ? 'Light mode' : 'Dark mode'}>
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          {inStudio ? (
            <a className="btn smallBtn black" href="#home">
              <ArrowLeft size={16} /> Home
            </a>
          ) : (
            <a className="btn smallBtn black" href={'#' + session.tool}>
              {session.documents.length ? 'Resume studio' : 'Open studio'} <ArrowUpRight size={17} />
            </a>
          )}
          {!inStudio && (
            <button
              className="icon mobileMenu"
              aria-label="Toggle menu"
              aria-expanded={menu}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => show(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          )}
          {!inStudio && menu && (
            <div className="flyout mobileMenu" onPointerDown={(e) => e.stopPropagation()}>
              <a href="#tools">Tools</a>
              <a href="#how">How it works</a>
              <a href="#faq">FAQ</a>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
function Footer({ studio }) {
  return (
    <footer className={studio ? 'compact' : ''}>
      <div className="container footerInner">
        <Brand />
        <span>
          Created by <b>RHLIVERSE</b>
        </span>
        <button
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            })
          }
        >
          Back to top <ArrowUp size={15} />
        </button>
      </div>
    </footer>
  )
}
function App() {
  const [route, setRoute] = useState(hash)
  const [dark, setDark] = useState(themeChoice)
  const [session, setSession] = useState({ tool: 'merge', documents: [] })
  const [help, setHelp] = useState(false)
  const tool = findTool(route)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('pdfnex.theme', dark ? 'dark' : 'light')
    } catch {}
  }, [dark])
  useEffect(() => {
    const change = () => {
      setHelp(false)
      setRoute(hash())
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.title = tool ? tool.name + ' — PDFnex' : 'PDFnex — Merge, split and organize PDFs'
    if (tool) setSession((s) => ({ ...s, tool: tool.id }))
    if (!['how', 'faq', 'tools'].includes(route)) window.scrollTo(0, 0)
    else requestAnimationFrame(() => document.getElementById(route)?.scrollIntoView())
  }, [route])
  return (
    <>
      <Header
        inStudio={!!tool}
        session={session}
        dark={dark}
        toggle={() => setDark(!dark)}
        help={() => setHelp(true)}
      />
      {!tool && (
        <Landing
          hasDocs={!!session.documents.length}
          startSample={() => {
            if (session.documents.length) {
              location.hash = session.tool
              return
            }
            setSession((s) => ({ ...s, sample: true }))
            location.hash = 'merge'
          }}
        />
      )}
      {(tool || session.documents.length > 0) && (
        <div hidden={!tool}>
          <Suspense fallback={<p className="loading">Opening studio…</p>}>
            <Studio
              active={!!tool}
              tool={tool || findTool(session.tool)}
              session={session}
              setSession={setSession}
              help={help}
              setHelp={setHelp}
            />
          </Suspense>
        </div>
      )}
      <Footer studio={!!tool} />
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
