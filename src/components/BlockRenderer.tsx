import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, Copy, Expand, FileText, Link2, Maximize2 } from 'lucide-react'
import { blockElementId } from '../data'
import { InteractivePieChart } from './InteractivePieChart'
import type { DocBlock, MediaModalState } from '../types'

interface BlockRendererProps {
  block: DocBlock
  chapterId: string
  sectionIndex: number
  blockIndex: number
  onOpenMedia: (media: MediaModalState) => void
  onOpenPage: (page: number) => void
}

const URL_PATTERN = /(https?:\/\/[^\s<>"')]+|www\.[^\s<>"')]+)/g
const JAVASCRIPT_KEYWORDS = new Set([
  'async', 'await', 'catch', 'const', 'else', 'function', 'if', 'let', 'new', 'return', 'throw', 'try', 'var',
])
const JAVASCRIPT_TOKEN_PATTERN =
  /(\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:async|await|catch|const|else|function|if|let|new|return|throw|try|var)\b|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*(?=\s*\()|===|!==|=>|==|!=|<=|>=|\?\.|&&|\|\||[{}()[\].,;:]|[=+\-*\/!<>])/g
const JSON_TOKEN_PATTERN = /("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[\{\}\[\],:])/g

function HighlightedCode({ code, language }: { code: string; language?: string }) {
  if (language?.toLowerCase() === 'json') {
    const tokens = code.split(JSON_TOKEN_PATTERN)
    return (
      <>
        {tokens.map((token, index) => {
          if (!token) return null
          let tokenClass: string | undefined
          if (token.startsWith('"')) {
            tokenClass = tokens[index + 1]?.trimStart().startsWith(':')
              ? 'code-token-property'
              : 'code-token-string'
          } else if (/^(true|false|null)$/.test(token)) tokenClass = 'code-token-keyword'
          else if (/^-?\d/.test(token)) tokenClass = 'code-token-number'
          else if (['{', '}', '[', ']', ',', ':'].includes(token)) tokenClass = 'code-token-operator'
          return tokenClass
            ? <span key={index} className={tokenClass}>{token}</span>
            : <span key={index}>{token}</span>
        })}
      </>
    )
  }

  if (!['js', 'javascript', 'ts', 'typescript'].includes(language?.toLowerCase() ?? '')) {
    return <>{code}</>
  }

  return (
    <>
      {code.split(JAVASCRIPT_TOKEN_PATTERN).map((token, index) => {
        if (!token) return null
        let tokenClass: string | undefined
        if (token.startsWith('//')) tokenClass = 'code-token-comment'
        else if (/^(["'`])/.test(token)) tokenClass = 'code-token-string'
        else if (JAVASCRIPT_KEYWORDS.has(token)) tokenClass = 'code-token-keyword'
        else if (/^\d/.test(token)) tokenClass = 'code-token-number'
        else if (/^[A-Za-z_$][\w$]*$/.test(token)) tokenClass = 'code-token-function'
        else if (/^(===|!==|=>|==|!=|<=|>=|\?\.|&&|\|\||[=+\-*\/!<>])$/.test(token)) {
          tokenClass = 'code-token-operator'
        }
        return tokenClass
          ? <span key={index} className={tokenClass}>{token}</span>
          : <span key={index}>{token}</span>
      })}
    </>
  )
}

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, index) => {
        if (/^https?:\/\//i.test(part) || /^www\./i.test(part)) {
          const href = /^www\./i.test(part) ? `https://${part}` : part
          return (
            <a key={index} href={href} target="_blank" rel="noreferrer noopener">
              {part}
            </a>
          )
        }
        return <span key={index}>{part}</span>
      })}
    </>
  )
}

function SourcePageLink({ page, onOpen }: { page: number; onOpen: (page: number) => void }) {
  return (
    <button type="button" className="source-page-link" onClick={() => onOpen(page)}>
      p. {page} <FileText size={12} aria-hidden="true" />
      <span className="sr-only">Abrir página original {page}</span>
    </button>
  )
}

export function BlockRenderer({
  block,
  chapterId,
  sectionIndex,
  blockIndex,
  onOpenMedia,
  onOpenPage,
}: BlockRendererProps) {
  const [copied, setCopied] = useState(false)
  const id = blockElementId(chapterId, sectionIndex, blockIndex)
  const showPageLink = block.type !== 'heading' && Boolean(block.sourcePage)

  async function copyCode() {
    const code = block.code ?? ''
    let successful = false
    try {
      await navigator.clipboard.writeText(code)
      successful = true
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = code
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      successful = document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    if (successful) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  function openImage() {
    if (!block.image) return
    onOpenMedia({
      src: block.image,
      title: block.caption || `Figura da página ${block.sourcePage ?? '—'}`,
      caption: block.caption,
      source: block.source,
      page: block.sourcePage,
      downloadName: `insumed-${block.type}-p${block.sourcePage ?? '000'}.webp`,
    })
  }

  function openTableImage(original: { image: string; page: number }) {
    onOpenMedia({
      src: original.image,
      title: block.caption || `Tabela da página ${block.sourcePage ?? '—'}`,
      caption: block.caption,
      source: block.source,
      page: original.page,
      downloadName: `insumed-tabela-p${String(original.page).padStart(3, '0')}.webp`,
    })
  }

  let content: ReactNode = null

  if (block.type === 'heading') {
    const level = Math.min(6, Math.max(2, (block.level ?? 1) + 1))
    const Tag = `h${level}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
    content = (
      <Tag className={`doc-heading doc-heading--${level}`}>
        {block.number && <span className="heading-number">{block.number}</span>}
        {block.text}
      </Tag>
    )
  } else if (block.type === 'paragraph') {
    const paragraph = (
      <p className={block.kind === 'reference' ? 'doc-paragraph doc-reference' : 'doc-paragraph'}>
        <Linkified text={block.text ?? ''} />
      </p>
    )
    if (!block.role) {
      content = paragraph
    } else {
      const showLogo = block.role.startsWith('capa-')
      content = (
        <div className={`cover-block cover-block--${block.role}`}>
          {showLogo && <img className="cover-logo" src="/insumed-logo.webp" alt="INSUMED" />}
          {paragraph}
        </div>
      )
    }
  } else if (block.type === 'list') {
    content = (
      <ul className="doc-list">
        {(block.items ?? []).map((item, index) => (
          <li key={index}><Linkified text={item} /></li>
        ))}
      </ul>
    )
  } else if (block.type === 'code') {
    const codeCard = (
      <div className="code-card">
        <div className="code-toolbar">
          <span>{block.language || 'text'}</span>
          <button type="button" onClick={copyCode} aria-label="Copiar código">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? ' Copiado' : ' Copiar'}
          </button>
        </div>
        <pre><code><HighlightedCode code={block.code ?? ''} language={block.language} /></code></pre>
        {block.image && (
          <div className="code-tools">
            <button
              type="button"
              onClick={openImage}
              aria-label={`Ver imagem original${block.caption ? `: ${block.caption}` : ''}`}
            >
              <Expand size={14} /> Ver imagem original
            </button>
          </div>
        )}
      </div>
    )
    content = block.image ? (
      <figure className="figure-card figure-card--code">
        {codeCard}
        <figcaption>
          {block.caption && <span>{block.caption}</span>}
          {block.source && <small>{block.source}</small>}
        </figcaption>
      </figure>
    ) : codeCard
  } else if (block.type === 'figure') {
    content = (
      <figure className="figure-card">
        {block.interactiveChart && (
          <div className="figure-interactive">
            <InteractivePieChart chart={block.interactiveChart} />
            {block.image && (
              <button type="button" className="figure-original-button" onClick={openImage}>
                <Expand size={14} /> Ver gráfico original
              </button>
            )}
          </div>
        )}
        {!block.interactiveChart && block.image && (
          <button type="button" className="media-button" onClick={openImage} aria-label="Ampliar imagem">
            <img
              src={block.image}
              alt={block.caption || `Imagem da página ${block.sourcePage ?? 'documentação'}`}
              loading="lazy"
              decoding="async"
            />
            <span className="media-overlay"><Maximize2 size={18} /> Ampliar</span>
          </button>
        )}
        <figcaption>
          {block.kind === 'diagram' && <span className="figure-kind">Diagrama</span>}
          {block.caption && <span>{block.caption}</span>}
          {block.source && <small>{block.source}</small>}
        </figcaption>
      </figure>
    )
  } else if (block.type === 'table') {
    const rows = block.rows ?? []
    const colCount = Math.max(0, ...rows.map((row) => row.length))
    const originalImages = block.originalImages ?? (
      block.image && block.sourcePage
        ? [{ image: block.image, page: block.sourcePage }]
        : []
    )
    const tableCaption = block.caption && (
      <p className="table-caption">
        {block.caption}
        {block.footnoteRef && block.footnoteLink && (
          <Link
            className="footnote-ref"
            to={block.footnoteLink}
            aria-label={`Ver nota de rodapé ${block.footnoteRef}`}
          >
            <sup>{block.footnoteRef}</sup>
          </Link>
        )}
      </p>
    )
    content = (
      <div className={`table-card${block.originalOnly ? ' table-card--original' : ''}`}>
        {!block.captionBelow && tableCaption}
        {block.originalOnly ? (
          <div className="table-originals">
            {originalImages.map((original) => (
              <figure className="table-original" key={original.image}>
                <button
                  type="button"
                  className="media-button"
                  onClick={() => openTableImage(original)}
                  aria-label={`Ampliar tabela original da página ${original.page}`}
                >
                  <img
                    src={original.image}
                    alt={`Tabela original da página ${original.page}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="media-overlay"><Maximize2 size={18} /> Ampliar</span>
                </button>
                <figcaption>Página original {original.page}</figcaption>
              </figure>
            ))}
          </div>
        ) : rows.length > 0 && (
          <div className="table-scroll" tabIndex={0} role="region" aria-label={block.caption || 'Tabela'}>
            <table>
              {rows[0] && (
                <thead>
                  <tr>
                    {rows[0].map((cell, index) => (
                      <th key={index} scope="col">{cell}</th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {rows.slice(1).map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {Array.from({ length: colCount }, (_, index) => (
                      <td key={index}>{row[index] ?? ''}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {block.captionBelow && tableCaption}
        {!block.originalOnly && (
          <div className="table-tools">
            {originalImages.map((original, index) => (
              <button
                key={original.image}
                type="button"
                onClick={() => openTableImage(original)}
                aria-label={`Ver tabela original da página ${original.page}`}
              >
                <Expand size={14} />
                {originalImages.length === 1 ? 'Ver tabela original' : `Ver original · p. ${original.page}`}
                {index === 0 && originalImages.length > 1 && <span className="sr-only">, primeira página</span>}
              </button>
            ))}
            {block.source && <small>{block.source}</small>}
          </div>
        )}
      </div>
    )
  } else if (block.type === 'caption') {
    content = <p className="doc-caption">{block.text}</p>
  } else if (block.type === 'source') {
    content = <p className="doc-source">{block.text}</p>
  } else if (block.type === 'footnote') {
    const number = block.footnoteNumber ?? 1
    content = (
      <aside className="footnote-card" aria-label={`Nota de rodapé ${number}`}>
        <span className="footnote-number" aria-hidden="true">{number}</span>
        <div className="footnote-body">
          <p className="footnote-title">
            Nota de rodapé {number} · sites citados no Quadro 1
          </p>
          <ol className="footnote-list">
            {(block.items ?? []).map((item, index) => {
              const href = block.links?.[index]
              return (
                <li key={item}>
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer noopener">
                      <Link2 size={13} aria-hidden="true" />
                      <span>{item}</span>
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  ) : <span>{item}</span>}
                </li>
              )
            })}
          </ol>
          {block.footnoteReturn && (
            <Link className="footnote-return" to={block.footnoteReturn}>
              Voltar ao trecho citado
            </Link>
          )}
        </div>
      </aside>
    )
  }

  const wrapperClass = [
    'doc-block',
    `doc-block--${block.type}`,
    block.kind === 'reference' ? 'doc-block--reference' : '',
    block.role ? 'doc-block--cover' : '',
  ].filter(Boolean).join(' ')

  return (
    <div id={id} className={wrapperClass}>
      {content}
      {showPageLink && block.sourcePage && (
        <div className="block-foot">
          <SourcePageLink page={block.sourcePage} onOpen={onOpenPage} />
        </div>
      )}
    </div>
  )
}
