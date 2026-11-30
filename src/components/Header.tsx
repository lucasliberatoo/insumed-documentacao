import { NavLink } from 'react-router-dom'
import { BookOpen, ClipboardList, Menu, Search } from 'lucide-react'

interface HeaderProps {
  navOpen: boolean
  onToggleNav: () => void
  onOpenSearch: () => void
}

export function Header({ navOpen, onToggleNav, onOpenSearch }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <button
          type="button"
          className="icon-button nav-toggle"
          onClick={onToggleNav}
          aria-label={navOpen ? 'Ocultar navegação' : 'Exibir navegação'}
          aria-expanded={navOpen}
        >
          <Menu size={20} />
        </button>

        <NavLink to="/introducao" className="brand">
          <span className="brand-mark" aria-hidden="true">IN</span>
          <span className="brand-copy">
            <strong>INSUMED</strong>
            <small>Documentação TCC · 2.0</small>
          </span>
        </NavLink>

        <nav className="header-links" aria-label="Navegação principal">
          <NavLink to="/introducao" className={({ isActive }) => isActive ? 'header-link is-active' : 'header-link'}>
            <BookOpen size={16} />
            Documentação
          </NavLink>
          <NavLink to="/inventario" className={({ isActive }) => isActive ? 'header-link is-active' : 'header-link'}>
            <ClipboardList size={16} />
            Inventário
          </NavLink>
        </nav>

        <button type="button" className="search-trigger" onClick={onOpenSearch} aria-label="Pesquisar na documentação">
          <Search size={17} />
          <span>Pesquisar</span>
          <kbd>Ctrl K</kbd>
        </button>
      </div>
    </header>
  )
}
