import { useState } from 'react'

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Pencil,
  Phone,
  User,
  WalletCards,
} from 'lucide-react'

import Button from '../../components/Button'
import type { Student } from './StudentsPage'
import './StudentDetailPage.css'

type StudentDetailTab =
  'Visão geral' | 'Financeiro' | 'Presenças' | 'Graduação' | 'Dados'

type StudentDetailPageProps = {
  student: Student
  onBack: () => void
}

const tabs: StudentDetailTab[] = [
  'Visão geral',
  'Financeiro',
  'Presenças',
  'Graduação',
  'Dados',
]

const nextBeltByCurrent: Record<string, string> = {
  'Faixa branca': 'Faixa azul',
  'Faixa amarela': 'Próxima graduação',
  'Faixa azul': 'Faixa roxa',
  'Faixa roxa': 'Faixa marrom',
}

function getFinanceClass(finance: Student['finance']) {
  if (finance === 'Em atraso') return 'danger'
  if (finance === 'Vence hoje') return 'warning'
  return 'success'
}

function StudentDetailPage({ student, onBack }: StudentDetailPageProps) {
  const [activeTab, setActiveTab] = useState<StudentDetailTab>('Visão geral')

  const financeClass = getFinanceClass(student.finance)
  const nextBelt = nextBeltByCurrent[student.belt] ?? 'Próxima graduação'

  return (
    <section className="student-detail-page">
      <div className="student-detail-page__back-row">
        <button className="student-detail-back" onClick={onBack} type="button">
          <ArrowLeft aria-hidden="true" size={17} />
          Voltar para alunos
        </button>
      </div>

      <section className="student-profile-hero">
        <div className="student-profile-hero__identity">
          <div className="student-profile-avatar" aria-hidden="true">
            {student.initials}
          </div>

          <div className="student-profile-hero__title">
            <span className="student-profile-hero__eyebrow">
              Ficha do aluno
            </span>
            <h1>{student.name}</h1>
            <div className="student-profile-hero__meta">
              <span>{student.status}</span>
              <span aria-hidden="true">•</span>
              <span>{student.belt}</span>
              <span aria-hidden="true">•</span>
              <span>{student.className}</span>
            </div>
          </div>
        </div>

        <div className="student-profile-hero__actions">
          <span
            className={`student-profile-finance student-profile-finance--${financeClass}`}
          >
            <span aria-hidden="true" />
            {student.finance}
          </span>

          <Button variant="secondary">
            <Pencil aria-hidden="true" size={16} />
            Editar dados
          </Button>
        </div>

        <div className="student-profile-summary">
          <div>
            <span>Frequência</span>
            <strong>{student.attendance}</strong>
            <small>últimos 30 dias</small>
          </div>
          <div>
            <span>Mensalidade</span>
            <strong>R$ 90</strong>
            <small>valor atual</small>
          </div>
          <div>
            <span>Vencimento</span>
            <strong>Dia 10</strong>
            <small>todo mês</small>
          </div>
          <div>
            <span>Turma</span>
            <strong>{student.className}</strong>
            <small>vínculo atual</small>
          </div>
        </div>
      </section>

      <nav
        className="student-detail-tabs"
        aria-label="Seções da ficha do aluno"
      >
        {tabs.map((tab) => (
          <button
            className={`student-detail-tab ${
              activeTab === tab ? 'student-detail-tab--active' : ''
            }`}
            key={tab}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === 'Visão geral' && (
        <div className="student-detail-layout">
          <div className="student-detail-main">
            <section className="student-detail-card">
              <header className="student-detail-card__header">
                <div>
                  <span>Resumo</span>
                  <h2>Situação do aluno</h2>
                </div>
                <CheckCircle2 aria-hidden="true" size={20} />
              </header>

              <div className="student-status-grid">
                <div className="student-status-item">
                  <div className="student-status-item__icon student-status-item__icon--finance">
                    <CircleDollarSign aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <span>Financeiro</span>
                    <strong>{student.finance}</strong>
                    <small>Mensalidade de R$ 90</small>
                  </div>
                </div>

                <div className="student-status-item">
                  <div className="student-status-item__icon">
                    <ClipboardCheck aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <span>Presenças</span>
                    <strong>{student.attendance}</strong>
                    <small>Frequência nos últimos 30 dias</small>
                  </div>
                </div>

                <div className="student-status-item">
                  <div className="student-status-item__icon">
                    <GraduationCap aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <span>Graduação</span>
                    <strong>{student.belt}</strong>
                    <small>Modalidade Jiu-jitsu</small>
                  </div>
                </div>

                <div className="student-status-item">
                  <div className="student-status-item__icon">
                    <CalendarDays aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <span>Turma</span>
                    <strong>{student.className}</strong>
                    <small>Vínculo atual</small>
                  </div>
                </div>
              </div>
            </section>

            <section className="student-detail-card">
              <header className="student-detail-card__header">
                <div>
                  <span>Atividade</span>
                  <h2>Movimentações recentes</h2>
                </div>
              </header>

              <div className="student-timeline">
                <article>
                  <div className="student-timeline__icon">
                    <ClipboardCheck aria-hidden="true" size={16} />
                  </div>
                  <div>
                    <strong>Presença registrada</strong>
                    <span>Turma {student.className}</span>
                  </div>
                  <time>Hoje, 19:04</time>
                </article>

                <article>
                  <div className="student-timeline__icon">
                    <WalletCards aria-hidden="true" size={16} />
                  </div>
                  <div>
                    <strong>Mensalidade registrada</strong>
                    <span>Pagamento via Pix • R$ 90</span>
                  </div>
                  <time>10/10</time>
                </article>

                <article>
                  <div className="student-timeline__icon">
                    <GraduationCap aria-hidden="true" size={16} />
                  </div>
                  <div>
                    <strong>Graduação atualizada</strong>
                    <span>{student.belt}</span>
                  </div>
                  <time>18/08</time>
                </article>
              </div>
            </section>
          </div>

          <aside className="student-detail-side">
            <section className="student-detail-card student-contact-card">
              <header className="student-detail-card__header">
                <div>
                  <span>Contato</span>
                  <h2>Dados rápidos</h2>
                </div>
              </header>

              <div className="student-contact-row">
                <Phone aria-hidden="true" size={17} />
                <div>
                  <span>WhatsApp</span>
                  <strong>{student.phone}</strong>
                </div>
              </div>

              <div className="student-contact-row">
                <User aria-hidden="true" size={17} />
                <div>
                  <span>Situação</span>
                  <strong>{student.status}</strong>
                </div>
              </div>
            </section>

            <section className="student-detail-card student-next-step">
              <span className="student-next-step__label">Próximo objetivo</span>
              <GraduationCap aria-hidden="true" size={23} />
              <strong>{nextBelt}</strong>
              <p>Objetivo de graduação exibido de forma resumida.</p>
              <button type="button">Ver graduação</button>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'Financeiro' && (
        <section className="student-tab-panel">
          <header>
            <span>Financeiro</span>
            <h2>Mensalidades e pagamentos</h2>
            <p>Resumo financeiro individual do aluno.</p>
          </header>

          <div className="student-tab-cards">
            <article>
              <CircleDollarSign aria-hidden="true" size={20} />
              <span>Mensalidade atual</span>
              <strong>R$ 90</strong>
              <small>Vencimento todo dia 10</small>
            </article>
            <article>
              <WalletCards aria-hidden="true" size={20} />
              <span>Situação</span>
              <strong>{student.finance}</strong>
              <small>Referente ao mês atual</small>
            </article>
            <article>
              <CheckCircle2 aria-hidden="true" size={20} />
              <span>Último pagamento</span>
              <strong>10/10/2026</strong>
              <small>Pix • R$ 90</small>
            </article>
          </div>
        </section>
      )}

      {activeTab === 'Presenças' && (
        <section className="student-tab-panel">
          <header>
            <span>Presenças</span>
            <h2>Frequência do aluno</h2>
            <p>Acompanhamento individual de participação nas aulas.</p>
          </header>

          <div className="student-tab-cards">
            <article>
              <ClipboardCheck aria-hidden="true" size={20} />
              <span>Frequência</span>
              <strong>{student.attendance}</strong>
              <small>Últimos 30 dias</small>
            </article>
            <article>
              <CheckCircle2 aria-hidden="true" size={20} />
              <span>Presenças</span>
              <strong>18</strong>
              <small>No período atual</small>
            </article>
            <article>
              <Clock aria-hidden="true" size={20} />
              <span>Última presença</span>
              <strong>Hoje</strong>
              <small>19:04 • {student.className}</small>
            </article>
          </div>
        </section>
      )}

      {activeTab === 'Graduação' && (
        <section className="student-tab-panel">
          <header>
            <span>Graduação</span>
            <h2>Evolução na modalidade</h2>
            <p>Visão resumida da graduação atual e próximo objetivo.</p>
          </header>

          <div className="student-tab-cards student-tab-cards--two">
            <article>
              <GraduationCap aria-hidden="true" size={20} />
              <span>Graduação atual</span>
              <strong>{student.belt}</strong>
              <small>Jiu-jitsu</small>
            </article>
            <article>
              <CalendarDays aria-hidden="true" size={20} />
              <span>Próximo objetivo</span>
              <strong>{nextBelt}</strong>
              <small>Acompanhar evolução técnica</small>
            </article>
          </div>
        </section>
      )}

      {activeTab === 'Dados' && (
        <section className="student-tab-panel">
          <header className="student-tab-panel__data-header">
            <div>
              <span>Dados</span>
              <h2>Informações do aluno</h2>
              <p>Os dados ficam em modo de leitura até escolher editar.</p>
            </div>
            <Button variant="secondary">
              <Pencil aria-hidden="true" size={16} />
              Editar dados
            </Button>
          </header>

          <dl className="student-data-list">
            <div>
              <dt>Nome</dt>
              <dd>{student.name}</dd>
            </div>
            <div>
              <dt>WhatsApp</dt>
              <dd>{student.phone}</dd>
            </div>
            <div>
              <dt>Turma</dt>
              <dd>{student.className}</dd>
            </div>
            <div>
              <dt>Graduação</dt>
              <dd>{student.belt}</dd>
            </div>
            <div>
              <dt>Situação</dt>
              <dd>{student.status}</dd>
            </div>
            <div>
              <dt>Modalidade</dt>
              <dd>Jiu-jitsu</dd>
            </div>
          </dl>
        </section>
      )}
    </section>
  )
}

export default StudentDetailPage
