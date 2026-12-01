export type BlockType =
  | 'paragraph'
  | 'heading'
  | 'list'
  | 'code'
  | 'figure'
  | 'table'
  | 'caption'
  | 'source'
  | 'footnote'

export interface InteractivePieChartData {
  question: string
  responseCount: number
  segments: Array<{
    label: string
    count: number
    color: string
  }>
}

export interface DocBlock {
  type: BlockType
  text?: string
  items?: string[]
  links?: string[]
  code?: string
  language?: string
  caption?: string
  source?: string
  image?: string
  interactiveChart?: InteractivePieChartData
  originalOnly?: boolean
  captionBelow?: boolean
  originalImages?: Array<{
    image: string
    page: number
  }>
  rows?: string[][]
  bounds?: number[]
  bands?: number[][]
  sourcePage?: number
  width?: number
  height?: number
  level?: number
  number?: string | null
  kind?: string
  role?: string
  footnoteNumber?: number
  footnoteReturn?: string
  footnoteRef?: number
  footnoteLink?: string
}

export interface DocSection {
  id: string
  title: string
  number: string | null
  level: number
  blocks: DocBlock[]
}

export interface PageMeta {
  number: number
  image: string
  header: string
  printedPage: string
}

export interface Chapter {
  id: string
  title: string
  sections: DocSection[]
  pages: PageMeta[]
}

export interface InventoryItem {
  id: string
  title: string
  pages: number[]
  sections: number
  paragraphs: number
  headings: number
  lists: number
  figures: number
  diagrams: number
  tables: number
  codeBlocks: number
  captions: number
  footnotes: number
  imagesEmbedded: number
}

export interface AuditInfo {
  pages: Array<{
    page: number
    lines: number
    images: number
    tableRows: number
  }>
  images: number
  tables: number
  figures: number
  unmatchedImages: Array<{
    page: number
    xref: number
    size: number[]
  }>
}

export interface Documentation {
  source: string
  documentTitle: string
  pageCount: number
  chapterOrder: string[]
  chapters: Record<string, Chapter>
  inventory: InventoryItem[]
  audit: AuditInfo
}

export interface SearchEntry {
  id: string
  chapterId: string
  chapterTitle: string
  sectionTitle: string
  sectionIndex: number
  blockIndex: number
  page: number | null
  label: string
  text: string
}

export interface MediaModalState {
  src: string
  title: string
  caption?: string
  source?: string
  page?: number
  downloadName: string
}
