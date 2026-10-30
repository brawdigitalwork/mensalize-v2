import { useState, type FormEvent } from 'react'

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Link2,
  Pencil,
  Phone,
  Save,
  X,
  User,
  WalletCards,
} from 'lucide-react'

import Button from '../../components/Button'
import StudentInviteDialog from '../invitations/StudentInviteDialog'
import {
  formatCurrency as formatFinanceCurrency,
  formatPaymentDateTime,
  formatShortDate,
  getPaymentMethodLabel,
  type StudentFinanceData,
} from '../finance/financeData'
import {
  getClassName,
  getGraduationName,
  getModalityName,
  type AcademyCatalogs,
} from './academyCatalogs'
import {
  getGradeLabel,
  getGraduationProgressLabel,
  type GraduationHistoryEntry,
} from '../graduation/graduationData'
import type { Student } from './studentsData'
import './StudentDetailPage.css'

type StudentDetailTab =
  'Visão geral' | 'Financeiro' | 'Presenças' | 'Graduação' | 'Dados'

type StudentDetailPageProps = {
  catalogs: AcademyCatalogs
  student: Student
  onBack: () => void
  onUpdateStudent: (student: Student) => Promise<Student>
  financeData?: StudentFinanceData
  financeLoading?: boolean
  graduationHistory?: GraduationHistoryEntry[]
  onOpenGraduation?: (studentId: string) => void
  canInviteStudent?: boolean
}

type StudentEditDraft = {
  name: string
  phone: string
  classId: string
  status: Student['status']
}

type StudentEditErrors = Partial<Record<keyof StudentEditDraft, string>>

const tabs: StudentDetailTab[] = [
  'Visão geral',
  'Financeiro',
  'Presenças',
  'Graduação',
  'Dados',
]

function getFinanceClass(finance: Student['finance']) {
  if (finance === 'Em atraso') return 'danger'
  if (finance === 'Vence hoje') return 'warning'
  if (finance === 'Em dia') return 'success'
  return 'neutral'
}

const statusOptions: Student['status'][] = ['Ativo', 'Inativo']

function createEditDraft(student: Student): StudentEditDraft {
  return {
    name: student.name,
    phone: student.phone,
    classId: student.classId ?? '',
    status: student.status,
  }
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)

  if (digits.length <= 2) return digits
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function validateEditDraft(draft: StudentEditDraft): StudentEditErrors {
  const errors: StudentEditErrors = {}
  const phoneDigits = draft.phone.replace(/\D/g, '')

  if (draft.name.trim().length < 3) {
    errors.name = 'Informe um nome com pelo menos 3 caracteres.'
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.phone = 'Informe um WhatsApp com DDD e 10 ou 11 dígitos.'
  }

  return errors
}

function StudentDetailPage({
  catalogs,
  student,
  onBack,
  onUpdateStudent,
  financeData,
  financeLoading = false,
  graduationHistory = [],
  onOpenGraduation,
  canInviteStudent = false,
}: StudentDetailPageProps) {
  const [activeTab, setActiveTab] = useState<StudentDetailTab>('Visão geral')
  const [isEditing, setIsEditing] = useState(false)
  const [editDraft, setEditDraft] = useState<StudentEditDraft>(() =>
    createEditDraft(student),
  )
  const [editErrors, setEditErrors] = useState<StudentEditErrors>({})
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)

  const financeClass = getFinanceClass(student.finance)
  const className = getClassName(catalogs, student.classId)
  const graduationName = getGraduationName(catalogs, student.graduationId)
  const modalityName = getModalityName(catalogs, student.modalityId)
  const graduationProgress = getGraduationProgressLabel(student, catalogs)
  const classOptions = catalogs.classes.filter(
    (academyClass) =>
      academyClass.active && academyClass.modalityId === student.modalityId,
  )
  const latestFinancePayment = financeData?.payments[0] ?? null

  const hasRecentActivity = Boolean(
    student.history.lastAttendance ||
    latestFinancePayment ||
    student.history.lastGraduation,
  )

  function handleStartEditing() {
    setActiveTab('Dados')
    setEditDraft(createEditDraft(student))
    setEditErrors({})
    setSaveMessage('')
    setSaveError('')
    setIsEditing(true)
  }

  function handleCancelEditing() {
    setEditDraft(createEditDraft(student))
    setEditErrors({})
    setSaveError('')
    setIsEditing(false)
  }

  function updateEditDraft<Field extends keyof StudentEditDraft>(
    field: Field,
    value: StudentEditDraft[Field],
  ) {
    setEditDraft((currentDraft) => ({
      ...currentDraft,
      [field]: value,
    }))

    if (editErrors[field]) {
      setEditErrors((currentErrors) => ({
        ...currentErrors,
        [field]: undefined,
      }))
    }
  }

  async function handleSaveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors = validateEditDraft(editDraft)

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors)
      return
    }

    const updatedStudent: Student = {
      ...student,
      name: editDraft.name.trim(),
      initials: getInitials(editDraft.name),
      phone: formatPhone(editDraft.phone),
      classId: editDraft.classId || null,
      status: editDraft.status,
    }

    setSaving(true)
    setSaveError('')

    try {
      const savedStudent = await onUpdateStudent(updatedStudent)
      setEditDraft(createEditDraft(savedStudent))
      setEditErrors({})
      setIsEditing(false)
      setSaveMessage('Dados atualizados no Tring.')
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar as alterações.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="student-detail-page">
      {inviteOpen && (
        <StudentInviteDialog
          onClose={() => setInviteOpen(false)}
          studentId={student.id}
          studentName={student.name}
          hasPortalAccess={Boolean(student.hasPortalAccess)}
        />
      )}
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
              <span>{graduationName}</span>
              <span aria-hidden="true">•</span>
              <span>{className}</span>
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

          {canInviteStudent && (
            <>
              {student.hasPortalAccess && (
                <span className="student-profile-access-active">
                  <CheckCircle2 aria-hidden="true" size={16} />
                  Acesso ativo
                </span>
              )}
              <Button onClick={() => setInviteOpen(true)} variant="secondary">
                <Link2 aria-hidden="true" size={16} />
                {student.hasPortalAccess
                  ? 'Recuperar acesso'
                  : 'Convidar para o Tring'}
              </Button>
            </>
          )}

          <Button onClick={handleStartEditing} variant="secondary">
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
            <strong>{formatCurrency(student.monthlyFee)}</strong>
            <small>valor atual</small>
          </div>
          <div>
            <span>Vencimento</span>
            <strong>Dia {student.dueDay}</strong>
            <small>todo mês</small>
          </div>
          <div>
            <span>Turma</span>
            <strong>{className}</strong>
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
                    <small>
                      Mensalidade de {formatCurrency(student.monthlyFee)}
                    </small>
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
                    <strong>{graduationName}</strong>
                    <small>Modalidade {modalityName}</small>
                  </div>
                </div>

                <div className="student-status-item">
                  <div className="student-status-item__icon">
                    <CalendarDays aria-hidden="true" size={18} />
                  </div>
                  <div>
                    <span>Turma</span>
                    <strong>{className}</strong>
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

              {hasRecentActivity ? (
                <div className="student-timeline">
                  {student.history.lastAttendance && (
                    <article>
                      <div className="student-timeline__icon">
                        <ClipboardCheck aria-hidden="true" size={16} />
                      </div>
                      <div>
                        <strong>Presença registrada</strong>
                        <span>
                          Turma{' '}
                          {getClassName(
                            catalogs,
                            student.history.lastAttendance.classId,
                          )}
                        </span>
                      </div>
                      <time>
                        {student.history.lastAttendance.dateLabel},{' '}
                        {student.history.lastAttendance.time}
                      </time>
                    </article>
                  )}

                  {latestFinancePayment && (
                    <article>
                      <div className="student-timeline__icon">
                        <WalletCards aria-hidden="true" size={16} />
                      </div>
                      <div>
                        <strong>Mensalidade registrada</strong>
                        <span>
                          Pagamento via{' '}
                          {getPaymentMethodLabel(latestFinancePayment.method)} •{' '}
                          {formatFinanceCurrency(latestFinancePayment.amount)}
                        </span>
                      </div>
                      <time>
                        {formatPaymentDateTime(latestFinancePayment.paidAt)}
                      </time>
                    </article>
                  )}

                  {student.history.lastGraduation && (
                    <article>
                      <div className="student-timeline__icon">
                        <GraduationCap aria-hidden="true" size={16} />
                      </div>
                      <div>
                        <strong>Graduação atualizada</strong>
                        <span>
                          {getGraduationName(
                            catalogs,
                            student.history.lastGraduation.graduationId,
                          )}
                        </span>
                      </div>
                      <time>{student.history.lastGraduation.dateLabel}</time>
                    </article>
                  )}
                </div>
              ) : (
                <div className="student-empty-state">
                  <Clock aria-hidden="true" size={21} />
                  <strong>Nenhuma movimentação registrada ainda</strong>
                  <span>
                    Presenças, pagamentos e graduações aparecerão aqui conforme
                    forem registrados.
                  </span>
                </div>
              )}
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
              <strong>{graduationProgress}</strong>
              <p>Faixa e grau evoluem pelo histórico, não por edição solta.</p>
              <button
                onClick={() => onOpenGraduation?.(student.id)}
                type="button"
              >
                Ver graduação
              </button>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'Financeiro' && (
        <section className="student-tab-panel">
          <header>
            <span>Financeiro</span>
            <h2>Mensalidades e pagamentos</h2>
            <p>Resumo financeiro individual do aluno com dados do Supabase.</p>
          </header>

          {financeLoading ? (
            <div className="student-finance-loading">
              Carregando financeiro...
            </div>
          ) : (
            <>
              <div className="student-tab-cards">
                <article>
                  <CircleDollarSign aria-hidden="true" size={20} />
                  <span>Mensalidade atual</span>
                  <strong>{formatCurrency(student.monthlyFee)}</strong>
                  <small>Vencimento todo dia {student.dueDay}</small>
                </article>
                <article>
                  <WalletCards aria-hidden="true" size={20} />
                  <span>Situação</span>
                  <strong>{student.finance}</strong>
                  <small>Referente ao mês atual e débitos anteriores</small>
                </article>
                <article>
                  <CheckCircle2 aria-hidden="true" size={20} />
                  <span>Último pagamento</span>
                  <strong>
                    {latestFinancePayment
                      ? formatPaymentDateTime(latestFinancePayment.paidAt)
                      : 'Nenhum pagamento'}
                  </strong>
                  <small>
                    {latestFinancePayment
                      ? `${getPaymentMethodLabel(latestFinancePayment.method)} • ${formatFinanceCurrency(
                          latestFinancePayment.amount,
                        )}`
                      : 'Ainda não há pagamentos registrados.'}
                  </small>
                </article>
              </div>

              <div className="student-finance-history">
                <div className="student-finance-history__header">
                  <div>
                    <span>Histórico</span>
                    <h3>Mensalidades recentes</h3>
                  </div>
                </div>

                {financeData && financeData.charges.length > 0 ? (
                  financeData.charges.map((charge) => (
                    <div
                      className="student-finance-history__row"
                      key={charge.id}
                    >
                      <div>
                        <strong>{formatShortDate(charge.competence)}</strong>
                        <span>
                          Vencimento {formatShortDate(charge.dueDate)}
                        </span>
                      </div>
                      <div>
                        <span>Valor</span>
                        <strong>{formatFinanceCurrency(charge.amount)}</strong>
                      </div>
                      <div>
                        <span>Saldo</span>
                        <strong>{formatFinanceCurrency(charge.balance)}</strong>
                      </div>
                      <span
                        className={`student-finance-history__status student-finance-history__status--${charge.status}`}
                      >
                        {charge.status === 'paga'
                          ? 'Pago'
                          : charge.status === 'em_atraso'
                            ? 'Em atraso'
                            : charge.status === 'vence_hoje'
                              ? 'Vence hoje'
                              : charge.status === 'cancelada'
                                ? 'Cancelada'
                                : 'Em aberto'}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="student-finance-empty">
                    Nenhuma mensalidade registrada ainda.
                  </div>
                )}
              </div>
            </>
          )}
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
              <strong>{student.history.attendanceCount}</strong>
              <small>No período atual</small>
            </article>
            <article>
              <Clock aria-hidden="true" size={20} />
              <span>Última presença</span>
              <strong>
                {student.history.lastAttendance?.dateLabel ?? 'Nenhuma'}
              </strong>
              <small>
                {student.history.lastAttendance
                  ? `${student.history.lastAttendance.time} • ${getClassName(
                      catalogs,
                      student.history.lastAttendance.classId,
                    )}`
                  : 'Ainda não há presenças registradas.'}
              </small>
            </article>
          </div>
        </section>
      )}

      {activeTab === 'Graduação' && (
        <section className="student-tab-panel">
          <header className="student-graduation-header">
            <div>
              <span>Graduação</span>
              <h2>Evolução na modalidade</h2>
              <p>Faixa, grau e histórico registrados no Tring.</p>
            </div>

            {onOpenGraduation && (
              <Button onClick={() => onOpenGraduation(student.id)}>
                <GraduationCap aria-hidden="true" size={16} />
                Registrar evolução
              </Button>
            )}
          </header>

          <div className="student-tab-cards student-tab-cards--two">
            <article>
              <GraduationCap aria-hidden="true" size={20} />
              <span>Graduação atual</span>
              <strong>{graduationName}</strong>
              <small>
                {getGradeLabel(student.grade)} • {modalityName}
              </small>
            </article>
            <article>
              <CalendarDays aria-hidden="true" size={20} />
              <span>Próximo passo</span>
              <strong>{graduationProgress}</strong>
              <small>A decisão de promover continua sendo do professor.</small>
            </article>
          </div>

          <div className="student-graduation-history">
            <div className="student-graduation-history__header">
              <div>
                <span>Histórico</span>
                <h3>Evoluções registradas</h3>
              </div>
            </div>

            {graduationHistory.length > 0 ? (
              graduationHistory.map((entry) => (
                <article key={entry.id}>
                  <div className="student-graduation-history__dot" />
                  <div>
                    <strong>
                      {getGraduationName(catalogs, entry.graduationId)} •{' '}
                      {getGradeLabel(entry.grade)}
                    </strong>
                    <span>
                      {entry.note || 'Evolução registrada sem observação.'}
                    </span>
                  </div>
                  <time>
                    {new Intl.DateTimeFormat('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(new Date(`${entry.eventDate}T12:00:00Z`))}
                  </time>
                </article>
              ))
            ) : (
              <div className="student-graduation-history__empty">
                Nenhuma evolução foi registrada no histórico ainda.
              </div>
            )}
          </div>
        </section>
      )}

      {activeTab === 'Dados' && (
        <section className="student-tab-panel">
          <form className="student-edit-form" onSubmit={handleSaveStudent}>
            <header className="student-tab-panel__data-header">
              <div>
                <span>Dados</span>
                <h2>Informações do aluno</h2>
                <p>
                  {isEditing
                    ? 'Altere os dados cadastrais e salve quando terminar.'
                    : 'Os dados ficam em modo de leitura até escolher editar.'}
                </p>
              </div>

              <div className="student-edit-actions">
                {isEditing ? (
                  <>
                    <Button
                      disabled={saving}
                      onClick={handleCancelEditing}
                      type="button"
                      variant="secondary"
                    >
                      <X aria-hidden="true" size={16} />
                      Cancelar
                    </Button>
                    <Button disabled={saving} type="submit">
                      <Save aria-hidden="true" size={16} />
                      {saving ? 'Salvando...' : 'Salvar alterações'}
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={handleStartEditing}
                    type="button"
                    variant="secondary"
                  >
                    <Pencil aria-hidden="true" size={16} />
                    Editar dados
                  </Button>
                )}
              </div>
            </header>

            {saveMessage && !isEditing && (
              <div className="student-edit-feedback" role="status">
                <CheckCircle2 aria-hidden="true" size={16} />
                {saveMessage}
              </div>
            )}

            {saveError && isEditing && (
              <div
                className="student-edit-feedback student-edit-feedback--error"
                role="alert"
              >
                {saveError}
              </div>
            )}

            {isEditing ? (
              <>
                <div className="student-edit-grid">
                  <label
                    className={`student-edit-field ${
                      editErrors.name ? 'student-edit-field--error' : ''
                    }`}
                  >
                    <span>Nome</span>
                    <input
                      aria-invalid={Boolean(editErrors.name)}
                      autoComplete="name"
                      onChange={(event) =>
                        updateEditDraft('name', event.target.value)
                      }
                      type="text"
                      value={editDraft.name}
                    />
                    {editErrors.name && <small>{editErrors.name}</small>}
                  </label>

                  <label
                    className={`student-edit-field ${
                      editErrors.phone ? 'student-edit-field--error' : ''
                    }`}
                  >
                    <span>WhatsApp</span>
                    <input
                      aria-invalid={Boolean(editErrors.phone)}
                      autoComplete="tel"
                      inputMode="tel"
                      onChange={(event) =>
                        updateEditDraft(
                          'phone',
                          formatPhone(event.target.value),
                        )
                      }
                      type="tel"
                      value={editDraft.phone}
                    />
                    {editErrors.phone && <small>{editErrors.phone}</small>}
                  </label>

                  <label className="student-edit-field">
                    <span>Turma</span>
                    <select
                      onChange={(event) =>
                        updateEditDraft('classId', event.target.value)
                      }
                      value={editDraft.classId}
                    >
                      <option value="">Sem turma</option>
                      {classOptions.map((academyClass) => (
                        <option key={academyClass.id} value={academyClass.id}>
                          {academyClass.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="student-edit-field student-edit-field--readonly">
                    <span>Graduação</span>
                    <strong>
                      {graduationName} • {getGradeLabel(student.grade)}
                    </strong>
                    <small>
                      Altere faixa e grau somente pelo módulo Graduação.
                    </small>
                  </div>

                  <label className="student-edit-field">
                    <span>Situação</span>
                    <select
                      onChange={(event) =>
                        updateEditDraft(
                          'status',
                          event.target.value as Student['status'],
                        )
                      }
                      value={editDraft.status}
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="student-edit-field student-edit-field--readonly">
                    <span>Modalidade</span>
                    <strong>{modalityName}</strong>
                    <small>Modalidade cadastrada para este aluno.</small>
                  </div>
                </div>

                <p className="student-edit-note">
                  Financeiro, graduação, mensalidade e frequência continuam
                  sendo tratados nos módulos próprios.
                </p>
              </>
            ) : (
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
                  <dd>{className}</dd>
                </div>
                <div>
                  <dt>Graduação</dt>
                  <dd>{graduationName}</dd>
                </div>
                <div>
                  <dt>Situação</dt>
                  <dd>{student.status}</dd>
                </div>
                <div>
                  <dt>Modalidade</dt>
                  <dd>{modalityName}</dd>
                </div>
              </dl>
            )}
          </form>
        </section>
      )}
    </section>
  )
}

export default StudentDetailPage
