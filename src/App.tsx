import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { SearchOverlay } from './components/SearchOverlay'
import { ChapterPage } from './pages/ChapterPage'
import { InventoryPage } from './pages/InventoryPage'

function AppShell() {
  const [navOpen, setNavOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 961px)').matches,
  )
  const [searchOpen, setSearchOpen] = useState(false)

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
    <div className={navOpen ? 'app-shell' : 'app-shell nav-collapsed'}>
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <Header
        navOpen={navOpen}
        onToggleNav={() => setNavOpen((value) => !value)}
        onOpenSearch={() => setSearchOpen(true)}
      />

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
          <footer className="site-footer">
            <p>INSUMED 2.0 · Documentação integral do TCC</p>
            <p>Textos, figuras, tabelas, códigos e referências preservados do PDF original.</p>
          </footer>
        </main>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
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
