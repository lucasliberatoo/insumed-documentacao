import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Minus, Plus, RotateCcw, X } from 'lucide-react'
import type { MediaModalState } from '../types'

interface MediaModalProps {
  media: MediaModalState | null
  items: MediaModalState[]
  onClose: () => void
}

export function MediaModal({ media, items, onClose }: MediaModalProps) {
  const [zoom, setZoom] = useState(1)
  const [activeMedia, setActiveMedia] = useState(media)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    setActiveMedia(media)
    setZoom(1)
  }, [media])

  const currentIndex = items.findIndex((item) => item.src === activeMedia?.src)
  const displayedMedia = activeMedia ?? media

  function moveImage(direction: -1 | 1) {
    if (currentIndex < 0) return
    const next = items[currentIndex + direction]
    if (next) {
      setActiveMedia(next)
      setZoom(1)
    }
  }

  useEffect(() => {
    if (!media) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') moveImage(-1)
      if (event.key === 'ArrowRight') moveImage(1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [media, onClose, currentIndex, items])

  if (!media || !displayedMedia) return null

  return (
    <div className="modal-backdrop media-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="media-panel"
        role="dialog"
        aria-modal="true"
        aria-label={displayedMedia.title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="media-head">
          <div>
            <p className="media-eyebrow">Visualização ampliada</p>
            <h2>{displayedMedia.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar imagem">
            <X size={22} />
          </button>
        </header>

        <div
          className="media-stage"
          onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null }}
          onTouchEnd={(event) => {
            const startX = touchStartX.current
            const endX = event.changedTouches[0]?.clientX
            touchStartX.current = null
            if (startX === null || endX === undefined || Math.abs(endX - startX) < 60) return
            moveImage(endX < startX ? 1 : -1)
          }}
        >
          {currentIndex > 0 && (
            <button
              type="button"
              className="media-nav-button media-nav-button--previous"
              onClick={() => moveImage(-1)}
              aria-label="Imagem anterior"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <img
            src={displayedMedia.src}
            alt={displayedMedia.caption || displayedMedia.title}
            style={{ transform: `scale(${zoom})` }}
          />
          {currentIndex >= 0 && currentIndex < items.length - 1 && (
            <button
              type="button"
              className="media-nav-button media-nav-button--next"
              onClick={() => moveImage(1)}
              aria-label="Próxima imagem"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        <footer className="media-foot">
          <div className="media-info">
            {displayedMedia.caption && <p>{displayedMedia.caption}</p>}
            {displayedMedia.source && <small>{displayedMedia.source}</small>}
            {displayedMedia.page && <small>Página {displayedMedia.page} do PDF original</small>}
          </div>
          <div className="media-tools" aria-label="Controles da imagem">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Reduzir zoom">
              <Minus size={17} />
            </button>
            <span aria-live="polite">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} aria-label="Aumentar zoom">
              <Plus size={17} />
            </button>
            <button type="button" onClick={() => setZoom(1)} aria-label="Restaurar zoom">
              <RotateCcw size={16} />
            </button>
            <a href={displayedMedia.src} download={displayedMedia.downloadName} aria-label="Baixar imagem">
              <Download size={17} />
            </a>
          </div>
        </footer>
      </section>
    </div>
  )
}
