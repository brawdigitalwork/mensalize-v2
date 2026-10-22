import { useMemo, useState, type FormEvent } from 'react'

import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  GraduationCap,
  Save,
  UserRoundPlus,
  WalletCards,
  X,
} from 'lucide-react'

import Button from '../../components/Button'
import type { AcademyCatalogs } from './academyCatalogs'
import {
  createEmptyStudentHistory,
  formatStudentPhone,
  getStudentInitials,
  type Student,
} from './studentsData'
import './StudentCreatePage.css'

type NewStudent = Omit<Student, 'id' | 'createdAt'>

type StudentCreatePageProps = {
  catalogs: AcademyCatalogs
  onCancel: () => void
  onCreateStudent: (student: NewStudent) => Promise<void>
}

type StudentCreateDraft = {
  name: string
  phone: string
  classId: string
  graduationId: string
  status: Student['status']
  monthlyFee: string
  dueDay: string
}

type StudentCreateErrors = Partial<Record<keyof StudentCreateDraft, string>>

const statusOptions: Student['status'][] = ['Ativo', 'Inativo']

function validateDraft(draft: StudentCreateDraft): StudentCreateErrors {
  const errors: StudentCreateErrors = {}
  const phoneDigits = draft.phone.replace(/\D/g, '')
  const monthlyFee = Number(draft.monthlyFee)
  const dueDay = Number(draft.dueDay)

  if (draft.name.trim().length < 3) {
    errors.name = 'Informe um nome com pelo menos 3 caracteres.'
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.phone = 'Informe um WhatsApp com DDD e 10 ou 11 dígitos.'
  }

  if (!draft.graduationId) {
    errors.graduationId = 'Selecione uma graduação.'
  }

  if (!Number.isFinite(monthlyFee) || monthlyFee <= 0) {
    errors.monthlyFee = 'Informe um valor de mensalidade maior que zero.'
  }

  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    errors.dueDay = 'Informe um dia de vencimento entre 1 e 31.'
  }

  return errors
}

function StudentCreatePage({
  catalogs,
  onCancel,
  onCreateStudent,
}: StudentCreatePageProps) {
  const modality = useMemo(
    () => catalogs.modalities.find((item) => item.active) ?? null,
    [catalogs.modalities],
  )

  const classOptions = useMemo(
    () =>
      catalogs.classes.filter(
        (academyClass) =>
          academyClass.active && academyClass.modalityId === modality?.id,
      ),
    [catalogs.classes, modality?.id],
  )

  const graduationOptions = useMemo(
    () =>
      catalogs.graduations
        .filter(
          (graduation) =>
            graduation.active && graduation.modalityId === modality?.id,
        )
        .sort((a, b) => a.order - b.order),
    [catalogs.graduations, modality?.id],
  )

  const [draft, setDraft] = useState<StudentCreateDraft>(() => ({
    name: '',
    phone: '',
    classId: '',
    graduationId: graduationOptions[0]?.id ?? '',
    status: 'Ativo',
    monthlyFee: '90',
    dueDay: '10',
  }))
  const [errors, setErrors] = useState<StudentCreateErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function updateDraft<Field extends keyof StudentCreateDraft>(
    field: Field,
    value: StudentCreateDraft[Field],
  ) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      [field]: value,
    }))
    setSubmitError('')

    if (errors[field]) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        [field]: undefined,
      }))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateDraft(draft)

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    if (!modality) {
      setSubmitError('Nenhuma modalidade ativa foi encontrada para a academia.')
      return
    }

    setSubmitting(true)
    setSubmitError('')

    try {
      await onCreateStudent({
        name: draft.name.trim(),
        initials: getStudentInitials(draft.name),
        phone: formatStudentPhone(draft.phone),
        classId: draft.classId || null,
        graduationId: draft.graduationId || null,
        modalityId: modality.id,
        grade: 0,
        finance: 'Sem histórico',
        status: draft.status,
        attendance: '—',
        monthlyFee: Number(draft.monthlyFee),
        dueDay: Number(draft.dueDay),
        history: createEmptyStudentHistory(),
      })
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Não foi possível cadastrar o aluno.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="student-create-page">
      <button className="student-create-back" onClick={onCancel} type="button">
        <ArrowLeft aria-hidden="true" size={17} />
        Voltar para alunos
      </button>

      <form className="student-create-form" onSubmit={handleSubmit}>
        <header className="student-create-heading">
          <div>
            <span className="student-create-heading__eyebrow">
              Cadastro de aluno
            </span>
            <h1>Novo aluno</h1>
            <p>
              Cadastre os dados essenciais agora. Presenças, cobranças e demais
              históricos serão construídos a partir deste vínculo.
            </p>
          </div>

          <div className="student-create-heading__actions">
            <Button
              disabled={submitting}
              onClick={onCancel}
              type="button"
              variant="secondary"
            >
              <X aria-hidden="true" size={16} />
              Cancelar
            </Button>
            <Button disabled={submitting} type="submit">
              <Save aria-hidden="true" size={16} />
              {submitting ? 'Cadastrando...' : 'Cadastrar aluno'}
            </Button>
          </div>
        </header>

        {submitError && (
          <div className="student-create-submit-error" role="alert">
            {submitError}
          </div>
        )}

        <div className="student-create-layout">
          <section className="student-create-card">
            <header className="student-create-card__header">
              <div className="student-create-card__icon">
                <UserRoundPlus aria-hidden="true" size={19} />
              </div>
              <div>
                <span>Dados principais</span>
                <h2>Identificação e vínculo</h2>
                <p>Informações usadas na rotina da academia.</p>
              </div>
            </header>

            <div className="student-create-grid">
              <label
                className={`student-create-field student-create-field--wide ${
                  errors.name ? 'student-create-field--error' : ''
                }`}
              >
                <span>Nome completo</span>
                <input
                  aria-invalid={Boolean(errors.name)}
                  autoComplete="name"
                  autoFocus
                  onChange={(event) => updateDraft('name', event.target.value)}
                  placeholder="Ex.: Bruno Ferreira"
                  type="text"
                  value={draft.name}
                />
                {errors.name && <small>{errors.name}</small>}
              </label>

              <label
                className={`student-create-field ${
                  errors.phone ? 'student-create-field--error' : ''
                }`}
              >
                <span>WhatsApp</span>
                <input
                  aria-invalid={Boolean(errors.phone)}
                  autoComplete="tel"
                  inputMode="tel"
                  onChange={(event) =>
                    updateDraft('phone', formatStudentPhone(event.target.value))
                  }
                  placeholder="(31) 99999-9999"
                  type="tel"
                  value={draft.phone}
                />
                {errors.phone && <small>{errors.phone}</small>}
              </label>

              <label className="student-create-field">
                <span>Situação</span>
                <select
                  onChange={(event) =>
                    updateDraft(
                      'status',
                      event.target.value as Student['status'],
                    )
                  }
                  value={draft.status}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label className="student-create-field">
                <span>Turma</span>
                <select
                  onChange={(event) =>
                    updateDraft('classId', event.target.value)
                  }
                  value={draft.classId}
                >
                  <option value="">Sem turma</option>
                  {classOptions.map((academyClass) => (
                    <option key={academyClass.id} value={academyClass.id}>
                      {academyClass.name}
                    </option>
                  ))}
                </select>
              </label>

              <label
                className={`student-create-field ${
                  errors.graduationId ? 'student-create-field--error' : ''
                }`}
              >
                <span>Graduação</span>
                <select
                  aria-invalid={Boolean(errors.graduationId)}
                  onChange={(event) =>
                    updateDraft('graduationId', event.target.value)
                  }
                  value={draft.graduationId}
                >
                  {graduationOptions.map((graduation) => (
                    <option key={graduation.id} value={graduation.id}>
                      {graduation.name}
                    </option>
                  ))}
                </select>
                {errors.graduationId && <small>{errors.graduationId}</small>}
              </label>

              <div className="student-create-field student-create-field--readonly">
                <span>Modalidade</span>
                <strong>{modality?.name ?? 'Nenhuma modalidade ativa'}</strong>
                <small>Modalidade oficial cadastrada na academia.</small>
              </div>
            </div>
          </section>

          <aside className="student-create-side">
            <section className="student-create-card student-create-card--finance">
              <header className="student-create-card__header">
                <div className="student-create-card__icon student-create-card__icon--finance">
                  <WalletCards aria-hidden="true" size={19} />
                </div>
                <div>
                  <span>Financeiro inicial</span>
                  <h2>Mensalidade</h2>
                  <p>Defina o valor e o dia de vencimento.</p>
                </div>
              </header>

              <div className="student-create-finance-grid">
                <label
                  className={`student-create-field ${
                    errors.monthlyFee ? 'student-create-field--error' : ''
                  }`}
                >
                  <span>Valor mensal</span>
                  <div className="student-create-input-icon">
                    <CircleDollarSign aria-hidden="true" size={17} />
                    <input
                      aria-invalid={Boolean(errors.monthlyFee)}
                      inputMode="decimal"
                      min="0"
                      onChange={(event) =>
                        updateDraft('monthlyFee', event.target.value)
                      }
                      step="0.01"
                      type="number"
                      value={draft.monthlyFee}
                    />
                  </div>
                  {errors.monthlyFee && <small>{errors.monthlyFee}</small>}
                </label>

                <label
                  className={`student-create-field ${
                    errors.dueDay ? 'student-create-field--error' : ''
                  }`}
                >
                  <span>Dia de vencimento</span>
                  <div className="student-create-input-icon">
                    <CalendarDays aria-hidden="true" size={17} />
                    <input
                      aria-invalid={Boolean(errors.dueDay)}
                      inputMode="numeric"
                      max="31"
                      min="1"
                      onChange={(event) =>
                        updateDraft('dueDay', event.target.value)
                      }
                      type="number"
                      value={draft.dueDay}
                    />
                  </div>
                  {errors.dueDay && <small>{errors.dueDay}</small>}
                </label>
              </div>

              <div className="student-create-finance-note">
                <CheckCircle2 aria-hidden="true" size={17} />
                <div>
                  <strong>Cadastro financeiro preparado</strong>
                  <span>
                    O valor e o vencimento já serão salvos. Pagamentos entram
                    quando conectarmos o módulo Financeiro.
                  </span>
                </div>
              </div>
            </section>

            <section className="student-create-help">
              <GraduationCap aria-hidden="true" size={20} />
              <div>
                <strong>Catálogos oficiais</strong>
                <span>
                  Turma, graduação e modalidade vêm do Supabase e não podem ser
                  criadas por texto livre neste cadastro.
                </span>
              </div>
            </section>
          </aside>
        </div>

        <div className="student-create-mobile-actions">
          <Button
            disabled={submitting}
            onClick={onCancel}
            type="button"
            variant="secondary"
          >
            Cancelar
          </Button>
          <Button disabled={submitting} type="submit">
            {submitting ? 'Cadastrando...' : 'Cadastrar aluno'}
          </Button>
        </div>
      </form>
    </section>
  )
}

export default StudentCreatePage
