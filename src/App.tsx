import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import {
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
import { CoverPage } from './pages/CoverPage'
import { HeroContext } from './heroContext'
import { officialLinks } from './data'

const footerIcons = {
  site: Globe2,
  link: Link2,
  instagram: Instagram,
  github: Github,
  youtube: Youtube,
  whatsapp: MessageCircle,
}

const footerSocialLinks = officialLinks.filter((link) =>
  link.icon === 'instagram' || link.icon === 'github' || link.icon === 'youtube',
)

const footerGroups = [
  {
    title: 'Atendimento',
    links: officialLinks.filter((link) => link.icon === 'whatsapp'),
  },
  {
    title: 'Jurídico',
    links: [
      { label: 'Termos de Uso', href: 'https://insumed-navy.vercel.app/termos' },
      { label: 'Política de Privacidade', href: 'https://insumed-navy.vercel.app/privacidade' },
      { label: 'Segurança de Dados', href: 'https://insumed-navy.vercel.app/seguranca' },
    ],
  },
  {
    title: 'Redes sociais',
    links: footerSocialLinks,
  },
]

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-logo-mark">
            <img src="/insumed-footer-mark.webp" alt="INSUMED" />
          </div>

          <nav className="footer-socials" aria-label="Redes sociais do INSUMED">
            {footerSocialLinks.map((link) => {
              const Icon = footerIcons[link.icon]
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`${link.label} do INSUMED (abre em nova aba)`}
                >
                  <Icon size={26} aria-hidden="true" />
                </a>
              )
            })}
          </nav>

          <div className="footer-groups">
            {footerGroups.map((group) => (
              <section className="footer-group" key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noreferrer noopener">
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="footer-wordmark" aria-hidden="true">
          INSUMED
        </div>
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
        <Route path="/" element={<CoverPage />} />
        <Route element={<AppShell />}>
          <Route path="/:chapterId" element={<ChapterPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
