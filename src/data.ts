import raw from './content/documentation.json'
import type { Chapter, DocBlock, Documentation, InventoryItem, MediaModalState, SearchEntry } from './types'

export const documentation = raw as unknown as Documentation

export const officialLinks = [
  { label: 'Site oficial', href: 'https://insumed-navy.vercel.app', icon: 'site' },
  { label: 'Linktree', href: 'https://linktr.ee/insumedtcc', icon: 'link' },
  { label: 'Instagram', href: 'https://www.instagram.com/insumedtcc', icon: 'instagram' },
  { label: 'GitHub', href: 'https://github.com/insumedtcc2026', icon: 'github' },
  { label: 'YouTube', href: 'https://www.youtube.com/@Insumed-y7h', icon: 'youtube' },
  { label: 'Central de Ajuda', href: 'https://wa.me/5524981357165', icon: 'whatsapp' },
  { label: 'Fale Conosco', href: 'https://wa.me/5524981758970', icon: 'whatsapp' },
  { label: 'Suporte', href: 'https://wa.me/5524998732914', icon: 'whatsapp' },
] as const

export const chapters: Chapter[] = documentation.chapterOrder
  .map((id) => documentation.chapters[id])
  .filter(Boolean)

export const inventoryById: Record<string, InventoryItem> = Object.fromEntries(
  documentation.inventory.map((item) => [item.id, item]),
)

export const pageImageById = new Map<number, string>()
chapters.forEach((chapter) => {
  chapter.pages.forEach((page) => {
    if (!pageImageById.has(page.number)) pageImageById.set(page.number, page.image)
  })
})

export function openPageMedia(page: number): MediaModalState | null {
  const src = pageImageById.get(page)
  if (!src) return null
  return {
    src,
    title: `Página original ${page}`,
    caption: `Fac-símile da página ${page} do PDF original`,
    page,
    downloadName: `insumed-pagina-${String(page).padStart(3, '0')}.webp`,
  }
}

export const blockElementId = (
  chapterId: string,
  sectionIndex: number,
  blockIndex: number,
) => `bloco-${chapterId}-${sectionIndex}-${blockIndex}`

export const sectionElementId = (chapterId: string, sectionIndex: number) =>
  `secao-${chapterId}-${sectionIndex}`

export function chapterLabel(id: string): string {
  if (/^\d+$/.test(id)) return `Capítulo ${id}`
  if (id === 'introducao') return 'Abertura'
  if (id === 'referencias') return 'Referências'
  if (id === 'anexos') return 'Anexos'
  return id
}

export function chapterHeading(chapter: Chapter): string {
  const n = /^\d+$/.test(chapter.id) ? chapter.id : null
  return n ? `${n} — ${chapter.title}` : chapter.title
}

export function pageRange(pages: number[]): string {
  if (!pages.length) return '—'
  if (pages.length === 1) return `p. ${pages[0]}`
  return `p. ${pages[0]}–${pages[pages.length - 1]}`
}

function blockText(block: DocBlock): string {
  const parts: Array<string | undefined> = [
    block.text,
    block.caption,
    block.source,
    block.code,
    block.number ?? undefined,
  ]
  if (block.items) parts.push(...block.items)
  if (block.rows) parts.push(...block.rows.flat())
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
}

function blockLabel(block: DocBlock): string {
  switch (block.type) {
    case 'heading': return 'Título'
    case 'figure': return block.kind === 'diagram' ? 'Diagrama' : 'Figura'
    case 'table': return 'Tabela'
    case 'code': return 'Código'
    case 'list': return 'Lista'
    case 'caption': return 'Legenda'
    case 'source': return 'Fonte'
    case 'footnote': return 'Nota de rodapé'
    default: return 'Texto'
  }
}

export const searchEntries: SearchEntry[] = chapters.flatMap((chapter) =>
  chapter.sections.flatMap((section, sectionIndex) =>
    section.blocks.flatMap((block, blockIndex) => {
      const text = blockText(block)
      if (!text) return []
      return [{
        id: blockElementId(chapter.id, sectionIndex, blockIndex),
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        sectionTitle: section.title,
        sectionIndex,
        blockIndex,
        page: block.sourcePage ?? null,
        label: blockLabel(block),
        text: text.length > 360 ? `${text.slice(0, 357)}…` : text,
      }]
    }),
  ),
)

export function searchDocumentation(query: string): SearchEntry[] {
  const needle = query.trim().toLocaleLowerCase('pt-BR')
  if (needle.length < 2) return []
  const words = needle.split(/\s+/)
  const matches = searchEntries.filter((entry) => {
    const haystack = `${entry.text} ${entry.sectionTitle} ${entry.chapterTitle}`.toLocaleLowerCase('pt-BR')
    return words.every((word) => haystack.includes(word))
  })
  return matches.slice(0, 80)
}

export const preservationNotes = [
  {
    title: 'Texto integral',
    detail: 'Todo o texto extraído do PDF foi organizado em 592 blocos, sem resumo, exclusão ou reescrita.',
  },
  {
    title: 'Figuras e tabelas',
    detail: '121 figuras extraídas dos xrefs originais e 38 tabelas reconstruídas em HTML, com recorte fiel do PDF.',
  },
  {
    title: 'Fundos corrigidos',
    detail: 'Figuras 6, 7, 36, 41 e 45 foram recompostas sobre branco a partir da máscara de transparência original.',
  },
  {
    title: 'Figuras 98 e 99',
    detail: 'Transferidas das referências para os anexos, onde o questionário realmente pertence.',
  },
  {
    title: 'Nota de rodapé numerada',
    detail: 'Os seis sites do Quadro 1 viraram uma nota clicável, com links oficiais e retorno ao trecho citado.',
  },
  {
    title: 'Referências ABNT',
    detail: '27 entradas separadas, com URLs reconstruídas e nenhum dado bibliográfico inventado.',
  },
  {
    title: 'Páginas-fac-símile',
    detail: 'As 123 páginas originais estão disponíveis para conferência em qualquer bloco, pelo link “p. original”.',
  },
  {
    title: 'Marcadores 12×12 (páginas 46–47)',
    detail: 'Preservados no recorte exato da Tabela 27 e não duplicados como figuras isoladas.',
  },
  {
    title: 'URLs fragmentadas no PDF',
    detail: 'Recontruídas sem espaços indevidos; a auditoria textual confere as 123 páginas uma a uma.',
  },
]
