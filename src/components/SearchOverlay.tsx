import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileSearch, Search, X } from 'lucide-react'
import { chapterLabel, searchDocumentation } from '../data'

interface SearchOverlayProps {
  open: boolean
  onClose: () => void
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function Highlight({ text, query }: { text: string; query: string }) {
  const needle = query.trim()
  if (needle.length < 2) return <>{text}</>
  const pattern = new RegExp(`(${escapeRegExp(needle)})`, 'ig')
  return (
    <>
      {text.split(pattern).map((part, index) =>
        part.toLocaleLowerCase('pt-BR') === needle.toLocaleLowerCase('pt-BR')
          ? <mark key={index}>{part}</mark>
          : <span key={index}>{part}</span>,
      )}
    </>
  )
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const results = useMemo(() => searchDocumentation(query), [query])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  function go(chapterId: string, id: string) {
    navigate(`/${chapterId}#${id}`)
    onClose()
  }

  return (
    <div className="modal-backdrop search-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="search-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Pesquisa global"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="search-head">
          <div className="search-field">
            <Search size={20} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && results[0]) {
                  event.preventDefault()
                  go(results[0].chapterId, results[0].id)
                }
              }}
              placeholder="Buscar em toda a documentação…"
              aria-label="Termo de busca"
              autoComplete="off"
            />
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar pesquisa">
            <X size={20} />
          </button>
        </div>

        <div className="search-status" aria-live="polite">
          {query.trim().length < 2
            ? 'Digite ao menos 2 caracteres para pesquisar.'
            : `${results.length} ${results.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}${results.length === 80 ? ' (limite)' : ''}`}
        </div>

        <div className="search-results">
          {query.trim().length >= 2 && results.length === 0 && (
            <div className="search-empty">
              <FileSearch size={28} />
              <p>Nenhum trecho corresponde à busca.</p>
              <small>Tente outro termo ou verifique a ortografia.</small>
            </div>
          )}

          {results.map((entry) => (
            <button
              type="button"
              key={entry.id}
              className="search-result"
              onClick={() => go(entry.chapterId, entry.id)}
            >
              <span className="search-meta">
                <span className="search-kind">{entry.label}</span>
                <span>{chapterLabel(entry.chapterId)} · {entry.sectionTitle}</span>
                {entry.page && <span>p. {entry.page}</span>}
              </span>
              <span className="search-snippet"><Highlight text={entry.text} query={query} /></span>
            </button>
          ))}
        </div>

        <div className="search-footer">
          <span>Enter ou clique em um resultado para abrir</span>
          <kbd>Esc</kbd>
        </div>
      </section>
    </div>
  )
}
