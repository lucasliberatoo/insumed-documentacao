import { ArrowRight, GraduationCap, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks'

const authors = [
  'Ana Clara de Oliveira Freitas',
  'Ana Lívia Silva de Menezes Alves',
  'Isabelly da Cruz Almeida',
  'Kayki da Silva de Oliveira',
  'Lucas Marcelo Liberato da Silva',
  'Sara Delespostis Nascimento',
]

export function CoverPage() {
  usePageMeta(
    'Documentação Digital do TCC Insumed',
    'Capa digital do projeto INSUMED, desenvolvido na FAETEC pela turma do Ensino Médio Integrado em Informática para Internet.',
  )

  return (
    <main className="digital-cover">
      <div className="digital-cover__container">
        <header className="digital-cover__brand">
          <img src="/insumed-logo.webp" alt="INSUMED" />
          <span>Trabalho de conclusão de curso</span>
        </header>

        <div className="digital-cover__card">
          <section className="digital-cover__main" aria-labelledby="digital-cover-title">
            <p className="digital-cover__institution">
              <span>FAETEC</span>
              Escola Técnica Estadual de Volta Redonda
            </p>
            <p className="digital-cover__course">
              <GraduationCap size={17} aria-hidden="true" />
              Ensino Médio Integrado <span aria-hidden="true">·</span> Técnico em Informática para Internet
            </p>

            <h1 id="digital-cover-title">
              Documentação Digital
              <span>do TCC Insumed</span>
            </h1>

            <div className="digital-cover__project">
              <span>Projeto final</span>
              <h2>
                INSUMED: Sistema Web para a Informatização da Gestão Operacional e Agendamento da Coleta Periódica de Insumos para a Saúde
              </h2>
            </div>

            <p className="digital-cover__academic">
              Projeto final apresentado como requisito parcial para obtenção da nota de conclusão do curso Técnico em Informática para Internet.
            </p>

            <Link className="digital-cover__action" to="/introducao">
              Acessar documentação
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </section>

          <aside className="digital-cover__team" aria-labelledby="digital-cover-team-title">
            <div className="digital-cover__team-heading">
              <Users size={19} aria-hidden="true" />
              <h2 id="digital-cover-team-title">Equipe do projeto</h2>
            </div>
            <ol className="digital-cover__authors">
              {authors.map((author) => <li key={author}>{author}</li>)}
            </ol>

            <div className="digital-cover__responsibles">
              <h3>Orientação</h3>
              <p>M.Sc. Luciane Carvalho Jasmin de Deus</p>
              <h3>Banca examinadora</h3>
              <p>Professor Mestre Anderson Evandro Simeão</p>
              <p>Professor Mestre Henrique Barbosa de Souza Júnior</p>
            </div>

            <p className="digital-cover__location">
              <MapPin size={16} aria-hidden="true" />
              Volta Redonda · 2026
            </p>
          </aside>
        </div>

        <footer className="digital-cover__footer">
          <span>FAETEC</span>
          <span>Escola Técnica Estadual de Volta Redonda</span>
        </footer>
      </div>
    </main>
  )
}
