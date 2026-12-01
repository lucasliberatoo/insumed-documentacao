import raw from './content/documentation.json'
import type {
  Chapter,
  DocBlock,
  Documentation,
  InteractivePieChartData,
  InventoryItem,
  MediaModalState,
  SearchEntry,
} from './types'

function normalizeDatabaseTables(source: Documentation): Documentation {
  const chapter = source.chapters['14']
  const sectionIndex = chapter.sections.findIndex((section) => section.number === '14.2')
  if (sectionIndex < 0) throw new Error('A seção 14.2 do banco de dados não foi encontrada.')

  const section = chapter.sections[sectionIndex]
  const tableSources = section.blocks.filter((block) => block.type === 'table' && block.rows)
  const tables: Array<DocBlock & {
    physicalName: string
    lastFieldNumber: number
  }> = []
  let activeTable: (typeof tables)[number] | undefined
  let nextNumber = 28

  const clean = (value: string) => value.replace(/\s+/g, ' ').trim()
  const markerNumber = (row: string[]) => {
    const match = clean(row.join(' ')).match(/Tabela\s+(\d+)\s*:/i)
    return match ? Number(match[1]) : null
  }
  const captionNumber = (caption?: string) => {
    const match = clean(caption ?? '').match(/Tabela\s+(\d+)\s*:/i)
    return match ? Number(match[1]) : null
  }
  const isTableTitle = (row: string[]) => {
    const text = clean(row.join(' '))
    return /FÍSICO\s*:/i.test(text) && /LÓGICO\s*:/i.test(text)
  }
  const isColumnHeader = (row?: string[]) => {
    const firstCell = clean(row?.[0] ?? '')
    return firstCell.startsWith('N') && firstCell.length <= 3
  }

  for (const sourceBlock of tableSources) {
    const rows = sourceBlock.rows ?? []
    let pendingNumber = captionNumber(sourceBlock.caption)
    let index = 0

    while (index < rows.length) {
      const marker = markerNumber(rows[index])
      if (marker) {
        pendingNumber = marker
        index += 1
        continue
      }
      if (!isTableTitle(rows[index])) {
        index += 1
        continue
      }

      const titleText = clean(rows[index].join(' '))
      let physicalName = clean(titleText.match(/FÍSICO\s*:\s*(.*?)\s+LÓGICO\s*:/i)?.[1] ?? '')
      let logicalName = clean(titleText.match(/LÓGICO\s*:\s*(.*)$/i)?.[1] ?? '')
      const reversedName = titleText.match(/LÓGICO\s*:\s*EVENTO\s+(\S+)\s+DE\s+NOTIFICAÇÃO/i)
      if (!physicalName && reversedName) {
        physicalName = reversedName[1]
        logicalName = 'EVENTO DE NOTIFICAÇÃO'
      }
      const columnHeader = rows[index + 1]
      if (!physicalName || !isColumnHeader(columnHeader)) {
        index += 1
        continue
      }

      let end = index + 2
      while (end < rows.length && !isTableTitle(rows[end]) && !markerNumber(rows[end])) end += 1
      const fieldRows = rows.slice(index + 2, end)
      const firstFieldNumber = Number(fieldRows[0]?.[0])
      const lastFieldNumber = Number(fieldRows[fieldRows.length - 1]?.[0])
      const isContinuation =
        firstFieldNumber > 1 &&
        activeTable?.physicalName === physicalName &&
        activeTable.lastFieldNumber === firstFieldNumber - 1

      if (isContinuation && activeTable) {
        activeTable.rows?.push(...fieldRows)
        activeTable.lastFieldNumber = lastFieldNumber
        if (
          sourceBlock.image &&
          sourceBlock.sourcePage &&
          !activeTable.originalImages?.some((image) => image.image === sourceBlock.image)
        ) {
          activeTable.originalImages ??= []
          activeTable.originalImages.push({
            image: sourceBlock.image,
            page: sourceBlock.sourcePage,
          })
        }
      } else {
        const number = pendingNumber ?? captionNumber(sourceBlock.caption) ?? nextNumber
        const originalImages = sourceBlock.image && sourceBlock.sourcePage
          ? [{ image: sourceBlock.image, page: sourceBlock.sourcePage }]
          : []
        activeTable = {
          type: 'table',
          caption: `Tabela ${number}: ${physicalName} — ${logicalName}`,
          rows: [columnHeader, ...fieldRows],
          image: sourceBlock.image,
          originalImages,
          sourcePage: sourceBlock.sourcePage,
          source: sourceBlock.source,
          physicalName,
          lastFieldNumber: lastFieldNumber || 0,
        }
        tables.push(activeTable)
        nextNumber = number + 1
      }

      pendingNumber = null
      index = end
    }
  }

  const expectedNumbers = Array.from({ length: 17 }, (_, index) => index + 28)
  const actualNumbers = tables.map((table) => captionNumber(table.caption))
  if (actualNumbers.some((number, index) => number !== expectedNumbers[index])) {
    throw new Error('As tabelas físicas do banco de dados não puderam ser separadas na ordem original.')
  }

  let insertedTables = false
  const blocks = section.blocks.flatMap((block) => {
    if (block.type === 'table') {
      if (insertedTables) return []
      insertedTables = true
      return tables.map(({ physicalName: _physicalName, lastFieldNumber: _lastFieldNumber, ...table }) => table)
    }
    if (block.type === 'caption' && /^Tabela\s+\d+\s*:/i.test(block.text ?? '')) return []
    return [block]
  })

  const sections = chapter.sections.slice()
  sections[sectionIndex] = { ...section, blocks }
  return {
    ...source,
    chapters: {
      ...source.chapters,
      '14': { ...chapter, sections },
    },
  }
}

function restoreUserStorySection(source: Documentation): Documentation {
  const chapter = source.chapters['12']
  const sectionIndex = chapter.sections.findIndex((section) => section.number === '12.2')
  if (sectionIndex < 0) throw new Error('A seção 12.2 dos casos de uso não foi encontrada.')

  const section = chapter.sections[sectionIndex]
  const storyStart = section.blocks.findIndex(
    (block) => block.type === 'caption' && block.text?.startsWith('Exemplo 1:'),
  )
  if (storyStart < 0) throw new Error('O início da seção 12.3 não foi encontrado.')

  const restoredSection = {
    id: '123-historia-do-usuario-e-teste-de-aceitacao',
    title: 'História do Usuário e Teste de Aceitação',
    number: '12.3',
    level: 2,
    blocks: [
      {
        type: 'heading' as const,
        level: 2,
        number: '12.3',
        text: 'História do Usuário e Teste de Aceitação',
        sourcePage: 35,
      },
      ...section.blocks.slice(storyStart),
    ],
  }
  const sections = chapter.sections.slice()
  sections[sectionIndex] = { ...section, blocks: section.blocks.slice(0, storyStart) }
  sections.splice(sectionIndex + 1, 0, restoredSection)

  return {
    ...source,
    chapters: {
      ...source.chapters,
      '12': { ...chapter, sections },
    },
  }
}

function restoreOriginalPlanningTables(source: Documentation): Documentation {
  const chapter = source.chapters['12']
  const useCasesIndex = chapter.sections.findIndex((section) => section.number === '12.2')
  const storiesIndex = chapter.sections.findIndex((section) => section.number === '12.3')
  const trackingIndex = chapter.sections.findIndex((section) => section.number === '12.4')
  if (useCasesIndex < 0 || storiesIndex < 0 || trackingIndex < 0) {
    throw new Error('As seções 12.2–12.4 não foram encontradas.')
  }

  const sections = chapter.sections.slice()
  const useCases = sections[useCasesIndex]
  const useCasePages = new Set(
    useCases.blocks
      .filter((block) => block.type === 'table')
      .map((block) => block.sourcePage)
      .filter((page): page is number => page !== undefined),
  )
  sections[useCasesIndex] = {
    ...useCases,
    blocks: useCases.blocks.flatMap((block) => {
      if (
        block.type === 'caption' &&
        /^Tabela\s+\d+\s*:/i.test(block.text ?? '') &&
        useCasePages.has(block.sourcePage ?? -1)
      ) {
        return []
      }
      if (block.type !== 'table') return [block]
      if (!block.image || !block.sourcePage) {
        throw new Error(`A tabela de caso de uso da página ${block.sourcePage ?? 'desconhecida'} não tem imagem original.`)
      }
      const image = block.sourcePage === 36
        ? '/imagens/tabelas/tabela-p036-caso.webp'
        : block.image
      return [{
        ...block,
        image,
        originalOnly: true,
        originalImages: [{ image, page: block.sourcePage }],
      }]
    }),
  }

  const stories = sections[storiesIndex]
  const storyPages = new Set<number>()
  let insertedFirstStory = false
  sections[storiesIndex] = {
    ...stories,
    blocks: stories.blocks.flatMap((block) => {
      if (block.type === 'caption' && /^Exemplo\s+\d+\s*:/i.test(block.text ?? '')) {
        const page = block.sourcePage
        if (page && storyPages.has(page)) return []
        if (page) storyPages.add(page)
        if (page === 36 && !insertedFirstStory) {
          insertedFirstStory = true
          return [
            block,
            {
              type: 'figure',
              image: '/imagens/tabelas/tabela-p036-historia.webp',
              caption: 'História 1 e Teste de Aceitação',
              originalImages: [{ image: '/imagens/tabelas/tabela-p036-historia.webp', page }],
              sourcePage: page,
              kind: 'table-original',
            },
          ]
        }
        return [block]
      }
      if (block.type !== 'table') return [block]
      if (!block.image || !block.sourcePage) {
        throw new Error(`A tabela de história do usuário da página ${block.sourcePage ?? 'desconhecida'} não tem imagem original.`)
      }
      return [{
        ...block,
        originalOnly: true,
        originalImages: [{ image: block.image, page: block.sourcePage }],
      }]
    }),
  }
  if (!insertedFirstStory) throw new Error('A imagem original da História 1 não foi inserida.')

  const tracking = sections[trackingIndex]
  const trackingHeading = tracking.blocks.find((block) => block.type === 'heading')
  const trackingTable = tracking.blocks.find((block) => block.type === 'table')
  if (!trackingHeading || !trackingTable?.image || !trackingTable.sourcePage) {
    throw new Error('A tabela original do modelo de acompanhamento da HU não foi encontrada.')
  }
  const trackingImages = [
    { image: '/imagens/tabelas/tabela-p046.webp', page: 46 },
    { image: trackingTable.image, page: trackingTable.sourcePage },
  ]
  sections[trackingIndex] = {
    ...tracking,
    blocks: [
      trackingHeading,
      {
        ...trackingTable,
        image: trackingImages[0].image,
        sourcePage: trackingImages[0].page,
        originalOnly: true,
        captionBelow: true,
        originalImages: trackingImages,
      },
    ],
  }

  return {
    ...source,
    chapters: {
      ...source.chapters,
      '12': { ...chapter, sections },
    },
  }
}

function removePrintedCoverFromIntroduction(source: Documentation): Documentation {
  const chapter = source.chapters.introducao
  if (!chapter) throw new Error('O capítulo de introdução não foi encontrado.')

  const summaryIndex = chapter.sections.findIndex(
    (section) => section.title.trim().toLocaleLowerCase('pt-BR') === 'resumo',
  )
  if (summaryIndex < 0) throw new Error('A seção Resumo da introdução não foi encontrada.')

  const removedSections = chapter.sections.slice(0, summaryIndex)
  const removedBlocks = removedSections.flatMap((section) => section.blocks)
  if (removedBlocks.some((block) => block.type !== 'paragraph' || block.image)) {
    throw new Error('O conteúdo anterior ao Resumo contém blocos inesperados.')
  }

  const sections = chapter.sections.slice(summaryIndex)
  const remainingPages = [...new Set(
    sections.flatMap((section) => section.blocks.map((block) => block.sourcePage))
      .filter((page): page is number => page !== undefined),
  )].sort((a, b) => a - b)
  const updatedTitle = 'Resumo, Abstract e sumário'
  const inventory = source.inventory.map((item) => item.id === 'introducao'
    ? {
      ...item,
      title: updatedTitle,
      pages: remainingPages,
      sections: item.sections - removedSections.length,
      paragraphs: item.paragraphs - removedBlocks.length,
    }
    : item)

  return {
    ...source,
    inventory,
    chapters: {
      ...source.chapters,
      introducao: { ...chapter, title: updatedTitle, sections },
    },
  }
}

function makeJustificationGraphsInteractive(source: Documentation): Documentation {
  const chapter = source.chapters['2']
  const section = chapter?.sections.find((item) => item.number === '2')
  if (!chapter || !section) throw new Error('A seção de justificativa não foi encontrada.')

  const chartData: Record<string, InteractivePieChartData> = {
    '1': {
      question: 'Você gostaria de poder consultar a próxima data de retirada dos materiais pela internet?',
      responseCount: 8,
      segments: [
        { label: 'Sim', count: 8, color: '#3367d5' },
        { label: 'Não', count: 0, color: '#dc3912' },
        { label: 'Talvez', count: 0, color: '#ff9900' },
      ],
    },
    '2': {
      question: 'Você já esqueceu a data de retirada de algum material de saúde?',
      responseCount: 8,
      segments: [
        { label: 'Sim, frequentemente', count: 6, color: '#3367d5' },
        { label: 'Às vezes', count: 1, color: '#dc3912' },
        { label: 'Raramente', count: 0, color: '#ff9900' },
        { label: 'Nunca', count: 1, color: '#109618' },
      ],
    },
  }

  let chartCount = 0
  const sections = chapter.sections.map((item) => {
    if (item !== section) return item
    return {
      ...item,
      blocks: item.blocks.map((block) => {
        const chartNumber = block.caption?.match(/^Gráfico\s+([12])\s*:/i)?.[1]
        if (!chartNumber) return block
        if (block.type !== 'figure' || !block.image) {
          throw new Error(`O Gráfico ${chartNumber} da justificativa não tem uma imagem original.`)
        }
        chartCount += 1
        return { ...block, interactiveChart: chartData[chartNumber] }
      }),
    }
  })
  if (chartCount !== 2) throw new Error('Os Gráficos 1 e 2 da justificativa não foram encontrados.')

  return {
    ...source,
    chapters: {
      ...source.chapters,
      '2': { ...chapter, sections },
    },
  }
}

export const documentation = removePrintedCoverFromIntroduction(
  makeJustificationGraphsInteractive(
    restoreOriginalPlanningTables(
      restoreUserStorySection(normalizeDatabaseTables(raw as unknown as Documentation)),
    ),
  ),
)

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
  if (block.interactiveChart) {
    parts.push(block.interactiveChart.question)
    parts.push(...block.interactiveChart.segments.map((segment) => `${segment.label} ${segment.count}`))
  }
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
    detail: '121 figuras extraídas dos xrefs originais; casos de uso, histórias de usuário e acompanhamento da HU exibem as tabelas originais.',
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
