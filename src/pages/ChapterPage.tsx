import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUp, Download, Layers3, List, FileText, Printer } from 'lucide-react'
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

const originalContents = [
  ['1', 'Apresentação'],
  ['2', 'Justificativa'],
  ['3', 'Problema'],
  ['4', 'Hipótese'],
  ['5', 'Objetivo Geral'],
  ['6', 'Objetivos específicos'],
  ['7', 'Metodologias'],
  ['7.1', 'UML'],
  ['7.1.1', 'Diagrama de Caso de Uso'],
  ['7.1.2', 'MER – Modelo de Entidade e Relacionamento'],
  ['7.2', 'Design Thinking'],
  ['7.3', 'Metodologia Ágil'],
  ['7.3.1', 'Scrum'],
  ['8', 'Cronograma'],
  ['9', 'Softwares Semelhantes'],
  ['10', 'Alternativas e implementação'],
  ['10.1', 'Alternativa escolhida'],
  ['11', 'Plataforma de Hardware mínima recomendada.'],
  ['11.1', 'Plataforma de Software recomendada.'],
  ['12', 'Diagrama de Caso de Uso do Sistema'],
  ['12.1', 'Descrição dos Atores'],
  ['12.2', 'Tabelas de Caso de Uso'],
  ['12.3', 'História do Usuário e Teste de Aceitação'],
  ['12.4', 'Modelo de Acompanhamento da HU'],
  ['12.5', 'Modelo de Entidades e Relacionamentos'],
  ['13', 'Front End'],
  ['13.1', 'Padrão de Design'],
  ['13.1.1', 'Mapa de navegação;'],
  ['13.1.2', 'Protótipo de tela'],
  ['13.1.2.1', 'Apresentação das Telas'],
  ['13.1.2.2', 'Elementos do Design'],
  ['13.1.2.2.1', 'Tipografia'],
  ['13.1.2.2.2', 'Cores'],
  ['13.1.2.2.3', 'Imagens'],
  ['13.1.3', 'Estrutura em HTML 5'],
  ['13.1.4', 'Regras de Ouro'],
  ['14', 'Back End'],
  ['14.1', 'Arquitetura'],
  ['14.1.1', 'Visão Geral'],
  ['14.1.2', 'Padrão arquitetural:'],
  ['14.1.3', 'Estrutura de pastas:'],
  ['14.2', 'Banco de Dados'],
  ['14.3', 'Documentação da API (endpoints)'],
  ['14.3.3', 'Exemplos de requisição e resposta'],
  ['14.4', 'Segurança'],
  ['14.5', 'Tratamento de Erros e Códigos HTTP'],
  ['15', 'Considerações Finais'],
  ['16', 'Referências Bibliográficas'],
] as const

function ContentsLinks() {
  return (
    <ol className="original-toc">
      {originalContents.map(([number, title]) => {
        const chapterId = number === '16' ? 'referencias' : number.split('.')[0]
        const targetChapter = documentation.chapters[chapterId]
        const sectionIndex = targetChapter?.sections.findIndex((section) => section.number === number) ?? -1
        const targetIndex = sectionIndex >= 0 ? sectionIndex : 0
        const depth = number.split('.').length - 1
        return (
          <li key={number}>
            <Link
              to={`/${chapterId}#${sectionElementId(chapterId, targetIndex)}`}
              style={{ marginLeft: `${depth * 18}px` }}
            >
              <span>{number}.</span>
              <span>{title}</span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

export function ChapterPage() {
  const { chapterId = '' } = useParams()
  const location = useLocation()
  const chapter = documentation.chapters[chapterId]
  const [activeSection, setActiveSection] = useState(0)
  const [media, setMedia] = useState<MediaModalState | null>(null)
  const [readingProgress, setReadingProgress] = useState(0)
  const [showBackToTop, setShowBackToTop] = useState(false)

  const mediaItems = useMemo(() => {
    const seen = new Set<string>()
    const items: MediaModalState[] = []
    chapter?.sections.forEach((section) => {
      section.blocks.forEach((block) => {
        const originals = block.originalImages ?? (
          block.image && block.sourcePage
            ? [{ image: block.image, page: block.sourcePage }]
            : []
        )
        originals.forEach((original) => {
          if (seen.has(original.image)) return
          seen.add(original.image)
          items.push({
            src: original.image,
            title: block.caption || `Imagem da página ${original.page}`,
            caption: block.caption,
            source: block.source,
            page: original.page,
            downloadName: `insumed-${block.type}-p${String(original.page).padStart(3, '0')}.webp`,
          })
        })
      })
    })
    return items
  }, [chapter])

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
    const article = document.querySelector<HTMLElement>('.document-card')
    if (!article) return
    const documentCard = article

    let frame = 0
    function updateReadingProgress() {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        const top = window.scrollY + documentCard.getBoundingClientRect().top
        const range = Math.max(1, documentCard.offsetHeight - window.innerHeight)
        const progress = ((window.scrollY - top) / range) * 100
        setReadingProgress(Math.round(Math.min(100, Math.max(0, progress))))
        setShowBackToTop(window.scrollY > 500)
      })
    }

    window.addEventListener('scroll', updateReadingProgress, { passive: true })
    window.addEventListener('resize', updateReadingProgress)
    updateReadingProgress()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', updateReadingProgress)
      window.removeEventListener('resize', updateReadingProgress)
    }
  }, [chapterId])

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
            <p className="hero-eyebrow">INSUMED · Documentação Digital do TCC</p>
            <h1>{chapterHeading(chapter)}</h1>
            <p className="hero-lead">
              {chapterLabel(chapterId)} · {pageRange(inventory?.pages ?? chapter.pages.map((p) => p.number))}
              {inventory && <> · {inventory.sections} {inventory.sections === 1 ? 'seção' : 'seções'}</>}
            </p>
          </div>
        </header>
      </PageHero>

      <div
        className="reading-progress"
        role="progressbar"
        aria-label="Progresso da leitura do capítulo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={readingProgress}
      >
        <span style={{ width: `${readingProgress}%` }} />
      </div>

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
            <span className="document-card__count">{chapter.sections.length} seções</span>
            <div className="chapter-actions">
              <button type="button" onClick={() => window.print()}>
                <Printer size={15} /> Imprimir capítulo
              </button>
              <button
                type="button"
                title="Na janela de impressão, escolha Salvar como PDF."
                onClick={() => window.print()}
              >
                <Download size={15} /> Exportar PDF
              </button>
            </div>
          </div>

          {chapter.sections.map((section, sectionIndex) => (
            <section
              key={`${chapter.id}-${sectionIndex}`}
              id={sectionElementId(chapter.id, sectionIndex)}
              className="doc-section"
              aria-label={section.title}
            >
              {chapterId === 'introducao' && section.id === '-sumario'
                ? (
                  <>
                    {section.blocks.filter((block) => block.type === 'heading').map((block, blockIndex) => (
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
                    <ContentsLinks />
                  </>
                )
                : section.blocks.map((block, blockIndex) => (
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

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Voltar ao topo"
        >
          <ArrowUp size={19} />
        </button>
      )}

      <MediaModal items={mediaItems} media={media} onClose={() => setMedia(null)} />
    </>
  )
}
