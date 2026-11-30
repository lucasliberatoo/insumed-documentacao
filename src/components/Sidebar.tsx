import { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  AlertCircle,
  Beaker,
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Cpu,
  Database,
  FileText,
  Grid2X2,
  HeartPulse,
  Layers,
  Lightbulb,
  ListChecks,
  ListTree,
  Monitor,
  Paperclip,
  Palette,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { chapters, chapterLabel, sectionElementId } from '../data'

interface SidebarProps {
  open: boolean
  onNavigate: () => void
}

const chapterIcons: Record<string, LucideIcon> = {
  introducao: BookOpen,
  '1': Sparkles,
  '2': HeartPulse,
  '3': AlertCircle,
  '4': Lightbulb,
  '5': Target,
  '6': ListChecks,
  '7': Beaker,
  '8': CalendarDays,
  '9': Grid2X2,
  '10': Layers,
  '11': Monitor,
  '12': Cpu,
  '13': Palette,
  '14': Database,
  '15': CheckCircle2,
  referencias: BookMarked,
  anexos: Paperclip,
}

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const location = useLocation()
  const currentId = location.pathname.replace(/^\//, '') || 'introducao'
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([currentId]))

  useEffect(() => {
    setExpanded((prev) => new Set(prev).add(currentId))
  }, [currentId])

  const allExpanded = useMemo(
    () => chapters.every((chapter) => expanded.has(chapter.id)),
    [expanded],
  )

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setExpanded(allExpanded ? new Set() : new Set(chapters.map((chapter) => chapter.id)))
  }

  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Navegação lateral da documentação">
      <div className="sidebar-head">
        <span className="sidebar-title"><ListTree size={17} /> Sumário geral</span>
        <button type="button" className="sidebar-toggle-all" onClick={toggleAll}>
          {allExpanded ? 'Recolher' : 'Expandir'} tudo
        </button>
      </div>

      <nav className="sidebar-nav">
        <NavLink
          to="/inventario"
          onClick={onNavigate}
          className={({ isActive }) => isActive ? 'sidebar-inventory is-active' : 'sidebar-inventory'}
        >
          <ClipboardList size={16} />
          Inventário e checklist
        </NavLink>

        <ol className="chapter-list">
          {chapters.map((chapter) => {
            const isCurrent = currentId === chapter.id
            const isExpanded = expanded.has(chapter.id)
            const Icon = chapterIcons[chapter.id] ?? FileText
            return (
              <li key={chapter.id} className={isCurrent ? 'chapter-item is-current' : 'chapter-item'}>
                <div className="chapter-row">
                  <NavLink
                    to={`/${chapter.id}`}
                    onClick={onNavigate}
                    className="chapter-link"
                  >
                    <span className="chapter-icon" aria-hidden="true"><Icon size={16} /></span>
                    <span className="chapter-copy">
                      <span className="chapter-number">{chapterLabel(chapter.id)}</span>
                      <span className="chapter-name">{chapter.title}</span>
                    </span>
                  </NavLink>
                  {chapter.sections.length > 0 && (
                    <button
                      type="button"
                      className="chapter-expand"
                      onClick={() => toggle(chapter.id)}
                      aria-label={`${isExpanded ? 'Recolher' : 'Expandir'} seções de ${chapter.title}`}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                  )}
                </div>

                {isExpanded && chapter.sections.length > 0 && (
                  <ul className="section-list">
                    {chapter.sections.map((section, index) => (
                      <li key={`${chapter.id}-${index}`}>
                        <NavLink
                          to={`/${chapter.id}#${sectionElementId(chapter.id, index)}`}
                          onClick={onNavigate}
                          className={
                            location.hash === `#${sectionElementId(chapter.id, index)}`
                              ? 'section-link is-active'
                              : 'section-link'
                          }
                        >
                          {section.number && <span className="section-number">{section.number}</span>}
                          <span>{section.title}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
    </aside>
  )
}
