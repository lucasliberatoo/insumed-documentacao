import { useEffect, useState } from 'react'
import { Download, Minus, Plus, RotateCcw, X } from 'lucide-react'
import type { MediaModalState } from '../types'

interface MediaModalProps {
  media: MediaModalState | null
  onClose: () => void
}

export function MediaModal({ media, onClose }: MediaModalProps) {
  const [zoom, setZoom] = useState(1)

  useEffect(() => setZoom(1), [media?.src])

  useEffect(() => {
    if (!media) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [media, onClose])

  if (!media) return null

  return (
    <div className="modal-backdrop media-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="media-panel"
        role="dialog"
        aria-modal="true"
        aria-label={media.title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="media-head">
          <div>
            <p className="media-eyebrow">Visualização ampliada</p>
            <h2>{media.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar imagem">
            <X size={22} />
          </button>
        </header>

        <div className="media-stage">
          <img
            src={media.src}
            alt={media.caption || media.title}
            style={{ transform: `scale(${zoom})` }}
          />
        </div>

        <footer className="media-foot">
          <div className="media-info">
            {media.caption && <p>{media.caption}</p>}
            {media.source && <small>{media.source}</small>}
            {media.page && <small>Página {media.page} do PDF original</small>}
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
            <a href={media.src} download={media.downloadName} aria-label="Baixar imagem">
              <Download size={17} />
            </a>
          </div>
        </footer>
      </section>
    </div>
  )
}
