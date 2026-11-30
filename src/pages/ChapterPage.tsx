import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Layers3, List, FileText } from 'lucide-react'
import {
  chapters,
  chapterHeading,
  chapterLabel,
  documentation,
  inventoryById,
  openPageMedia,
  pageRange,
  sectionElementId,
} from '../data'
import { usePageMeta } from '../hooks'
import { BlockRenderer } from '../components/BlockRenderer'
import { MediaModal } from '../components/MediaModal'
import { PageHero } from '../components/PageHero'
import type { MediaModalState } from '../types'

export function ChapterPage() {
  const { chapterId = '' } = useParams()
  const location = useLocation()
  const chapter = documentation.chapters[chapterId]
  const [activeSection, setActiveSection] = useState(0)
  const [media, setMedia] = useState<MediaModalState | null>(null)

  const inventory = inventoryById[chapterId]
  const chapterIndex = chapters.findIndex((item) => item.id === chapterId)
  const previous = chapters[chapterIndex - 1]
  const next = chapters[chapterIndex + 1]

  usePageMeta(
    chapter ? `${chapterHeading(chapter)} — ${documentation.documentTitle}` : documentation.documentTitle,
    chapter
      ? `${chapter.title}. ${documentation.documentTitle}: texto, figuras, tabelas, códigos e referências preservados do PDF original.`
      : `${documentation.documentTitle}: texto, figuras, tabelas, códigos e referências preservados do PDF original.`,
  )

  useEffect(() => {
    if (!chapter) return
    const hash = location.hash.replace(/^#/, '')
    if (hash) {
      window.requestAnimationFrame(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }, [chapter, location.hash])

  useEffect(() => {
    if (!chapter) return
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) {
          const index = Number(visible[0].target.id.split('-').pop())
          if (Number.isInteger(index)) setActiveSection(index)
        }
      },
      { rootMargin: '-140px 0px -68% 0px', threshold: 0 },
    )
    chapter.sections.forEach((_, index) => {
      const element = document.getElementById(sectionElementId(chapterId, index))
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [chapter, chapterId])

  if (!chapter) return <Navigate to="/introducao" replace />

  const toc = chapter.sections.map((section, index) => {
    const heading = section.blocks.find((block) => block.type === 'heading')
    return {
      id: sectionElementId(chapterId, index),
      number: section.number || heading?.number || null,
      title: heading?.text || section.title,
      index,
    }
  })

  function openPage(page: number) {
    const target = openPageMedia(page)
    if (target) setMedia(target)
  }

  return (
    <>
      <PageHero>
        <header className="legal-hero">
          <div className="legal-hero__inner">
            <img className="hero-logo" src="/insumed-logo.webp" alt="INSUMED" />
            <p className="hero-eyebrow">INSUMED · Documentação Digital do TCC</p>
            <h1>{chapterHeading(chapter)}</h1>
            <p className="hero-lead">
              {chapterLabel(chapterId)} · {pageRange(inventory?.pages ?? chapter.pages.map((p) => p.number))}
              {inventory && <> · {inventory.sections} {inventory.sections === 1 ? 'seção' : 'seções'}</>}
            </p>
          </div>
        </header>
      </PageHero>

      <div className="content-wrap">
        {toc.length > 0 && (
          <nav className="toc-card" aria-label="Índice interno deste capítulo">
            <p className="toc-title"><List size={16} /> Nesta página</p>
            <ol>
              {toc.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/${chapterId}#${item.id}`}
                    className={activeSection === item.index ? 'toc-link is-active' : 'toc-link'}
                    onClick={() => setActiveSection(item.index)}
                  >
                    {item.number && <span>{item.number}</span>}
                    {item.title}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <article className="document-card">
          <div className="document-card__head">
            <Layers3 size={17} />
            <span>Conteúdo integral</span>
            <span className="document-card__count">{chapter.sections.length} seções</span>
          </div>

          {chapter.sections.map((section, sectionIndex) => (
            <section
              key={`${chapter.id}-${sectionIndex}`}
              id={sectionElementId(chapter.id, sectionIndex)}
              className="doc-section"
              aria-label={section.title}
            >
              {section.blocks.map((block, blockIndex) => (
                <BlockRenderer
                  key={blockIndex}
                  block={block}
                  chapterId={chapter.id}
                  sectionIndex={sectionIndex}
                  blockIndex={blockIndex}
                  onOpenMedia={setMedia}
                  onOpenPage={openPage}
                />
              ))}
            </section>
          ))}

          <div className="document-card__foot">
            <FileText size={16} />
            <p>
              Fonte: <strong>{documentation.source}</strong>. Cada bloco possui o link para a página original correspondente.
            </p>
          </div>
        </article>

        <nav className="chapter-pager" aria-label="Navegação entre capítulos">
          {previous ? (
            <Link to={`/${previous.id}`} className="pager-link pager-link--prev">
              <ArrowLeft size={17} />
              <span><small>Anterior</small>{chapterLabel(previous.id)} — {previous.title}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link to={`/${next.id}`} className="pager-link pager-link--next">
              <span><small>Próximo</small>{chapterLabel(next.id)} — {next.title}</span>
              <ArrowRight size={17} />
            </Link>
          ) : <span />}
        </nav>
      </div>

      <MediaModal media={media} onClose={() => setMedia(null)} />
    </>
  )
}
