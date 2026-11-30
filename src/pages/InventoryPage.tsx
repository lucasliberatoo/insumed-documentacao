import { Link } from 'react-router-dom'
import { CheckCircle2, ClipboardList, FileCheck2, Images, Table2 } from 'lucide-react'
import { chapterLabel, chapters, documentation, preservationNotes } from '../data'
import { usePageMeta } from '../hooks'
import { PageHero } from '../components/PageHero'

export function InventoryPage() {
  usePageMeta(
    `Inventário e checklist — ${documentation.documentTitle}`,
    `Inventário por capítulo, checklist de preservação e registros de auditoria da conversão integral do PDF: ${documentation.source}.`,
  )

  const totalBlocks = documentation.inventory.reduce(
    (sum, item) => sum + item.paragraphs + item.headings + item.lists + item.figures + item.tables + item.codeBlocks + item.captions + item.footnotes,
    0,
  )

  return (
    <>
      <PageHero>
        <header className="legal-hero">
          <div className="legal-hero__inner">
            <img className="hero-logo" src="/insumed-logo.webp" alt="INSUMED" />
            <p className="hero-eyebrow">Auditoria da conversão</p>
            <h1>Inventário e checklist</h1>
            <p className="hero-lead">
              Conferência por capítulo de todo o conteúdo preservado do PDF original · {documentation.pageCount} páginas
            </p>
          </div>
        </header>
      </PageHero>

      <div className="content-wrap">
        <section className="summary-grid" aria-label="Resumo da conversão">
          <div className="summary-item">
            <ClipboardList size={20} />
            <strong>{documentation.inventory.length}</strong>
            <span>capítulos e seções iniciais</span>
          </div>
          <div className="summary-item">
            <FileCheck2 size={20} />
            <strong>{totalBlocks}</strong>
            <span>blocos de conteúdo</span>
          </div>
          <div className="summary-item">
            <Images size={20} />
            <strong>{documentation.audit.figures}</strong>
            <span>figuras e diagramas</span>
          </div>
          <div className="summary-item">
            <Table2 size={20} />
            <strong>{documentation.audit.tables}</strong>
            <span>tabelas reconstruídas</span>
          </div>
        </section>

        <article className="document-card">
          <div className="document-card__head">
            <ClipboardList size={17} />
            <span>Inventário por capítulo</span>
          </div>

          <div className="inventory-scroll" tabIndex={0} role="region" aria-label="Tabela do inventário por capítulo">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th scope="col">Capítulo</th>
                  <th scope="col">Páginas</th>
                  <th scope="col">Seções</th>
                  <th scope="col">Parágrafos</th>
                  <th scope="col">Figuras</th>
                  <th scope="col">Tabelas</th>
                  <th scope="col">Notas</th>
                  <th scope="col">Código</th>
                </tr>
              </thead>
              <tbody>
                {documentation.inventory.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">
                      <Link to={`/${item.id}`}>
                        <small>{chapterLabel(item.id)}</small>
                        {item.title}
                      </Link>
                    </th>
                    <td>{item.pages[0]}–{item.pages[item.pages.length - 1]}</td>
                    <td>{item.sections}</td>
                    <td>{item.paragraphs}</td>
                    <td>{item.figures}{item.diagrams ? ` (${item.diagrams} diag.)` : ''}</td>
                    <td>{item.tables}</td>
                    <td>{item.footnotes}</td>
                    <td>{item.codeBlocks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <section className="checklist-card" aria-labelledby="checklist-title">
          <h2 id="checklist-title"><CheckCircle2 size={19} /> Checklist de preservação</h2>
          <ul>
            {preservationNotes.map((note) => (
              <li key={note.title}>
                <CheckCircle2 size={17} aria-hidden="true" />
                <div><strong>{note.title}</strong><p>{note.detail}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="notes-card" aria-labelledby="notes-title">
          <h2 id="notes-title">Registros e pendências</h2>
          <p>
            Nenhum trecho de texto, imagem, tabela, legenda, fonte, código ou referência foi descartado.
            Os pontos abaixo foram registrados para auditoria:
          </p>
          <ol>
            <li>
              <strong>Quebras editoriais de URL:</strong> o texto bruto do PDF fragmenta alguns endereços entre linhas.
              O JSON reconstrói esses endereços sem espaços indevidos e mantém o fac-símile da página para conferência.
            </li>
            <li>
              <strong>Marcadores 12×12 das páginas 46–47:</strong> estão preservados dentro do recorte exato da
              Tabela 27 e não foram repetidos como figuras independentes.
            </li>
            <li>
              <strong>Figuras 98 e 99:</strong> estavam classificadas entre as referências e foram reposicionadas
              nos anexos, junto ao questionário ao qual pertencem.
            </li>
            <li>
              <strong>Referências ABNT:</strong> 27 entradas foram separadas sem inclusão de dados externos; apenas
              quebras de URL e de “Acesso em” foram reconpostas.
            </li>
            <li>
              <strong>Auditoria textual:</strong> as 123 páginas do PDF foram integralmente conferidas. A diferença
              residual de tokens refere-se somente a marcadores estruturais do sumário já renderizados pela interface.
            </li>
          </ol>
          <p className="notes-footer">
            Projeto preparado para Vercel. Fonte oficial: <strong>{documentation.source}</strong>.
            {chapters.length} rotas de capítulo disponíveis.
          </p>
        </section>
      </div>
    </>
  )
}
