import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  GraduationCap,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'

import { BRAND } from '../../config/brand'
import type { AcademyCatalogs } from '../students/academyCatalogs'
import {
  formatCurrency,
  formatShortDate,
  getPaymentMethodLabel,
  type FinanceCharge,
} from '../finance/financeData'
import { getGradeLabel } from '../graduation/graduationData'
import {
  formatPortalDate,
  getNextTraining,
  type StudentPortalData,
} from './studentPortalData'
import './StudentPortalPage.css'

type StudentPortalPageProps = {
  academyName: string
  catalogs: AcademyCatalogs
  data: StudentPortalData
  onLogout: () => void
}

function getFirstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function getCurrentCharge(charges: FinanceCharge[]) {
  const monthKey = `${new Date().getFullYear()}-${String(
    new Date().getMonth() + 1,
  ).padStart(2, '0')}-01`

  return (
    charges.find((charge) => charge.competence === monthKey) ??
    charges.find((charge) => charge.status === 'em_atraso') ??
    null
  )
}

function getChargePresentation(charge: FinanceCharge | null) {
  if (!charge) {
    return {
      label: 'Sem cobrança emitida',
      detail: 'Quando a academia gerar sua mensalidade, ela aparece aqui.',
      tone: 'neutral',
    }
  }

  if (charge.status === 'paga') {
    return {
      label: 'Mensalidade em dia',
      detail: `Pagamento confirmado • ${formatCurrency(charge.amount)}`,
      tone: 'success',
    }
  }

  if (charge.status === 'em_atraso') {
    return {
      label: 'Mensalidade em atraso',
      detail: `${formatCurrency(charge.balance)} em aberto • venceu ${formatShortDate(charge.dueDate)}`,
      tone: 'danger',
    }
  }

  if (charge.status === 'vence_hoje') {
    return {
      label: 'Vence hoje',
      detail: `${formatCurrency(charge.balance)} em aberto`,
      tone: 'warning',
    }
  }

  return {
    label: 'Mensalidade em aberto',
    detail: `${formatCurrency(charge.balance)} • vence ${formatShortDate(charge.dueDate)}`,
    tone: 'neutral',
  }
}

export default function StudentPortalPage({
  academyName,
  catalogs,
  data,
  onLogout,
}: StudentPortalPageProps) {
  const { student, classInfo, finance, attendance, graduationHistory } = data
  const graduation = catalogs.graduations.find(
    (item) => item.id === student.graduationId,
  )
  const modality = catalogs.modalities.find(
    (item) => item.id === student.modalityId,
  )
  const nextTraining = classInfo ? getNextTraining(classInfo.schedules) : null
  const currentCharge = getCurrentCharge(finance.charges)
  const chargePresentation = getChargePresentation(currentCharge)
  const lastPayment = finance.payments[0]
  const lastGraduation = graduationHistory[0]

  return (
    <div className="student-portal">
      <header className="student-portal__header">
        <div className="student-portal__brand">
          <div className="student-portal__brand-mark" aria-hidden="true">
            {BRAND.mark}
          </div>
          <div>
            <strong>{BRAND.name}</strong>
            <span>{academyName}</span>
          </div>
        </div>

        <button
          aria-label="Sair do Tring"
          className="student-portal__logout"
          onClick={onLogout}
          type="button"
        >
          <LogOut aria-hidden="true" size={18} />
          <span>Sair</span>
        </button>
      </header>

      <main className="student-portal__content">
        <section className="student-portal__welcome">
          <div>
            <span className="student-portal__eyebrow">
              Sua rotina no tatame
            </span>
            <h1>
              {getGreeting()}, {getFirstName(student.name)}.
            </h1>
            <p>
              Aqui fica só o que importa para você treinar e acompanhar sua
              evolução.
            </p>
          </div>

          <div className="student-portal__identity">
            <span>{student.initials}</span>
            <div>
              <strong>{student.name}</strong>
              <small>
                {graduation?.name ?? 'Graduação não definida'} •{' '}
                {getGradeLabel(student.grade)}
              </small>
            </div>
          </div>
        </section>

        <section className="student-training-card">
          <div className="student-training-card__icon">
            <CalendarDays aria-hidden="true" size={24} />
          </div>

          <div className="student-training-card__main">
            <span className="student-training-card__label">
              Seu próximo treino
            </span>

            {classInfo && nextTraining ? (
              <>
                <div className="student-training-card__time">
                  <strong>{nextTraining.timeLabel}</strong>
                  <div>
                    <span>{nextTraining.relativeLabel}</span>
                    <small>
                      {nextTraining.dayLabel} • {nextTraining.dateLabel}
                    </small>
                  </div>
                </div>

                <div className="student-training-card__details">
                  <div>
                    <MapPin aria-hidden="true" size={16} />
                    <span>{classInfo.name}</span>
                  </div>
                  <div>
                    <UserRound aria-hidden="true" size={16} />
                    <span>
                      {classInfo.professors.length > 0
                        ? classInfo.professors
                            .map((professor) => professor.name)
                            .join(' / ')
                        : 'Professor a definir'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="student-training-card__empty">
                <strong>Seu próximo treino ainda não está definido.</strong>
                <span>A academia pode ajustar sua turma ou os horários.</span>
              </div>
            )}
          </div>
        </section>

        <section className="student-portal__grid">
          <article
            className={`student-status-card student-status-card--${chargePresentation.tone}`}
          >
            <div className="student-status-card__heading">
              <div>
                <span>Mensalidade</span>
                <strong>{chargePresentation.label}</strong>
              </div>
              <CreditCard aria-hidden="true" size={22} />
            </div>

            <p>{chargePresentation.detail}</p>

            {lastPayment && (
              <div className="student-status-card__footnote">
                <CheckCircle2 aria-hidden="true" size={15} />
                <span>
                  Último pagamento: {formatCurrency(lastPayment.amount)} via{' '}
                  {getPaymentMethodLabel(lastPayment.method)}
                </span>
              </div>
            )}
          </article>

          <article className="student-status-card student-status-card--attendance">
            <div className="student-status-card__heading">
              <div>
                <span>Últimos 30 dias</span>
                <strong>
                  {attendance.totalCount > 0
                    ? `${attendance.percentage}% de presença`
                    : 'Sem chamadas registradas'}
                </strong>
              </div>
              <ShieldCheck aria-hidden="true" size={22} />
            </div>

            <p>
              {attendance.totalCount > 0
                ? `${attendance.presentCount} presenças em ${attendance.totalCount} treinos registrados.`
                : 'Sua frequência aparece aqui assim que a academia finalizar as chamadas.'}
            </p>

            {attendance.totalCount > 0 && (
              <div className="student-attendance-progress" aria-hidden="true">
                <span style={{ width: `${attendance.percentage}%` }} />
              </div>
            )}
          </article>
        </section>

        <section className="student-portal__grid student-portal__grid--lower">
          <article className="student-panel">
            <div className="student-panel__heading">
              <div>
                <span className="student-portal__eyebrow">Evolução</span>
                <h2>Sua graduação</h2>
              </div>
              <GraduationCap aria-hidden="true" size={22} />
            </div>

            <div className="student-graduation">
              <div className="student-graduation__mark">
                <span>{student.grade}</span>
                <small>grau</small>
              </div>
              <div>
                <strong>{graduation?.name ?? 'Graduação não definida'}</strong>
                <span>{modality?.name ?? 'Modalidade'}</span>
              </div>
            </div>

            {lastGraduation ? (
              <div className="student-panel__note">
                <Sparkles aria-hidden="true" size={16} />
                <span>
                  Última evolução registrada em{' '}
                  {formatPortalDate(lastGraduation.eventDate)}.
                </span>
              </div>
            ) : (
              <div className="student-panel__note">
                <Sparkles aria-hidden="true" size={16} />
                <span>Seu histórico de evolução começa a aparecer aqui.</span>
              </div>
            )}
          </article>

          <article className="student-panel">
            <div className="student-panel__heading">
              <div>
                <span className="student-portal__eyebrow">Frequência</span>
                <h2>Treinos recentes</h2>
              </div>
              <Clock3 aria-hidden="true" size={22} />
            </div>

            {attendance.recent.length > 0 ? (
              <div className="student-attendance-list">
                {attendance.recent.map((record) => (
                  <div className="student-attendance-row" key={record.id}>
                    <div
                      className={`student-attendance-row__status student-attendance-row__status--${record.status}`}
                    >
                      {record.status === 'presente' ? (
                        <CheckCircle2 aria-hidden="true" size={17} />
                      ) : (
                        <Clock3 aria-hidden="true" size={17} />
                      )}
                    </div>
                    <div>
                      <strong>{formatPortalDate(record.date)}</strong>
                      <span>{record.time.slice(0, 5)}</span>
                    </div>
                    <small>
                      {record.status === 'presente' ? 'Presente' : 'Falta'}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <div className="student-panel__empty">
                <strong>Nenhum treino registrado ainda.</strong>
                <span>
                  Depois da primeira chamada finalizada, ele aparece aqui.
                </span>
              </div>
            )}
          </article>
        </section>

        <footer className="student-portal__footer">
          <span>{academyName}</span>
          <small>
            Seu perfil mostra apenas informações ligadas ao seu próprio
            cadastro.
          </small>
        </footer>
      </main>
    </div>
  )
}
