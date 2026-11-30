import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import {
  ExternalLink,
  Github,
  Globe2,
  Instagram,
  Link2,
  MessageCircle,
  Youtube,
} from 'lucide-react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { SearchOverlay } from './components/SearchOverlay'
import { ChapterPage } from './pages/ChapterPage'
import { InventoryPage } from './pages/InventoryPage'
import { HeroContext } from './heroContext'
import { documentation, officialLinks } from './data'

const footerIcons = {
  site: Globe2,
  link: Link2,
  instagram: Instagram,
  github: Github,
  youtube: Youtube,
  whatsapp: MessageCircle,
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <img src="/insumed-logo.webp" alt="INSUMED" />
          <div>
            <strong>{documentation.documentTitle}</strong>
            <p>Textos, figuras, tabelas, códigos e referências preservados do PDF original.</p>
            <small>Fonte oficial: {documentation.source}</small>
          </div>
        </div>

        <nav className="footer-links" aria-label="Links oficiais do INSUMED">
          {officialLinks.map((link) => {
            const Icon = footerIcons[link.icon]
            return (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`${link.label} — abre em nova aba`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{link.label}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )
          })}
        </nav>
      </div>
    </footer>
  )
}

function AppShell() {
  const [navOpen, setNavOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 961px)').matches,
  )
  const [searchOpen, setSearchOpen] = useState(false)
  const [heroTarget] = useState(() => document.createElement('div'))
  const heroSlotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const slot = heroSlotRef.current
    if (slot && !slot.contains(heroTarget)) slot.appendChild(heroTarget)
  }, [heroTarget])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <HeroContext.Provider value={heroTarget}>
      <div className={navOpen ? 'app-shell' : 'app-shell nav-collapsed'}>
        <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
        <Header
          navOpen={navOpen}
          onToggleNav={() => setNavOpen((value) => !value)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <div ref={heroSlotRef} className="hero-slot" />

        <div className="shell-body">
          {navOpen && (
            <button
              type="button"
              className="nav-backdrop"
              aria-label="Fechar navegação"
              onClick={() => setNavOpen(false)}
            />
          )}
          <Sidebar open={navOpen} onNavigate={() => {
            if (window.matchMedia('(max-width: 960px)').matches) setNavOpen(false)
          }} />
          <main id="conteudo" className="main-area">
            <Outlet />
          </main>
        </div>

        <SiteFooter />
        <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </HeroContext.Provider>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/introducao" replace />} />
          <Route path="/inventario" element={<InventoryPage />} />
          <Route path="/:chapterId" element={<ChapterPage />} />
          <Route path="*" element={<Navigate to="/introducao" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
