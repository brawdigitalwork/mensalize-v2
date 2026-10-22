import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  History,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'

import Button from '../../components/Button'
import {
  getClassName,
  getGraduationName,
  type AcademyCatalogs,
} from '../students/academyCatalogs'
import type { Student } from '../students/studentsData'
import {
  getCurrentMonthEvolutionCount,
  getGradeLabel,
  getGraduationMaxGrade,
  getGraduationProgressLabel,
  type GraduationHistoryEntry,
  type GraduationUpdateInput,
} from './graduationData'
import './GraduationPage.css'

type GraduationPageProps = {
  catalogs: AcademyCatalogs
  students: Student[]
  history: GraduationHistoryEntry[]
  error?: string
  initialStudentId?: string | null
  onRegisterEvolution: (input: GraduationUpdateInput) => Promise<void>
}

type EvolutionDraft = {
  graduationId: string
  grade: number
  eventDate: string
  note: string
}

function getLocalDateInputValue() {
  const now = new Date()
  const year = now.getFullYear()
  const month = `${now.getMonth() + 1}`.padStart(2, '0')
  const day = `${now.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatEventDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`))
}

function GraduationPage({
  catalogs,
  students,
  history,
  error = '',
  initialStudentId = null,
  onRegisterEvolution,
}: GraduationPageProps) {
  const activeStudents = useMemo(
    () =>
      students
        .filter((student) => student.status === 'Ativo')
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [students],
  )

  const initialStudent =
    activeStudents.find((student) => student.id === initialStudentId) ?? null

  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [graduationFilter, setGraduationFilter] = useState('all')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudent?.id ?? null,
  )
  const [draft, setDraft] = useState<EvolutionDraft>(() => ({
    graduationId:
      initialStudent?.graduationId ??
      catalogs.graduations.find(
        (graduation) =>
          graduation.active &&
          graduation.modalityId === initialStudent?.modalityId,
      )?.id ??
      '',
    grade: initialStudent?.grade ?? 0,
    eventDate: getLocalDateInputValue(),
    note: '',
  }))
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')

  const selectedStudent =
    activeStudents.find((student) => student.id === selectedStudentId) ?? null

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')

    return activeStudents.filter((student) => {
      const matchesSearch =
        !term || student.name.toLocaleLowerCase('pt-BR').includes(term)
      const matchesClass =
        classFilter === 'all' || student.classId === classFilter
      const matchesGraduation =
        graduationFilter === 'all' || student.graduationId === graduationFilter

      return matchesSearch && matchesClass && matchesGraduation
    })
  }, [activeStudents, classFilter, graduationFilter, search])

  const monthEvolutionCount = getCurrentMonthEvolutionCount(history)
  const reviewCount = activeStudents.filter((student) => {
    if (!student.graduationId) return false
    return (
      student.grade >= getGraduationMaxGrade(catalogs, student.graduationId)
    )
  }).length

  const visibleGraduations = useMemo(() => {
    if (!selectedStudent) return []

    return catalogs.graduations
      .filter(
        (graduation) =>
          graduation.active &&
          graduation.modalityId === selectedStudent.modalityId,
      )
      .sort((a, b) => a.order - b.order)
  }, [catalogs.graduations, selectedStudent])

  const selectedGraduation = visibleGraduations.find(
    (graduation) => graduation.id === draft.graduationId,
  )
  const maxGrade = selectedGraduation?.maxGrade ?? 4

  function openEvolution(student: Student, nextGrade = student.grade) {
    const fallbackGraduation = catalogs.graduations
      .filter(
        (graduation) =>
          graduation.active && graduation.modalityId === student.modalityId,
      )
      .sort((a, b) => a.order - b.order)[0]

    const graduationId = student.graduationId ?? fallbackGraduation?.id ?? ''
    const safeGrade = Math.min(
      nextGrade,
      getGraduationMaxGrade(catalogs, graduationId),
    )

    setSelectedStudentId(student.id)
    setDraft({
      graduationId,
      grade: safeGrade,
      eventDate: getLocalDateInputValue(),
      note: '',
    })
    setActionError('')
  }

  function closeEvolution() {
    if (saving) return
    setSelectedStudentId(null)
    setActionError('')
  }

  async function handleSave() {
    if (!selectedStudent || !draft.graduationId) return

    setSaving(true)
    setActionError('')

    try {
      await onRegisterEvolution({
        studentId: selectedStudent.id,
        graduationId: draft.graduationId,
        grade: draft.grade,
        eventDate: draft.eventDate,
        note: draft.note,
      })
      setSelectedStudentId(null)
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível registrar a evolução.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="graduation-page">
      <header className="graduation-header">
        <div>
          <span className="graduation-eyebrow">Evolução dos alunos</span>
          <h1>Graduação</h1>
          <p>
            Faixa e grau com histórico real, sem transformar a evolução em
            planilha.
          </p>
        </div>
      </header>

      {error && <div className="graduation-alert">{error}</div>}

      <section className="graduation-summary" aria-label="Resumo de graduação">
        <article>
          <div className="graduation-summary__icon">
            <Users aria-hidden="true" size={19} />
          </div>
          <span>Alunos acompanhados</span>
          <strong>{activeStudents.length}</strong>
          <small>alunos ativos visíveis para você</small>
        </article>

        <article>
          <div className="graduation-summary__icon">
            <Sparkles aria-hidden="true" size={19} />
          </div>
          <span>Evoluções no mês</span>
          <strong>{monthEvolutionCount}</strong>
          <small>graus ou faixas registrados</small>
        </article>

        <article>
          <div className="graduation-summary__icon">
            <GraduationCap aria-hidden="true" size={19} />
          </div>
          <span>Para revisar</span>
          <strong>{reviewCount}</strong>
          <small>chegaram ao último grau configurado</small>
        </article>
      </section>

      <section className="graduation-workspace">
        <div className="graduation-list-panel">
          <div className="graduation-list-panel__heading">
            <div>
              <span>Academia</span>
              <h2>Evolução dos alunos</h2>
            </div>
            <span className="graduation-count">{filteredStudents.length}</span>
          </div>

          <div className="graduation-filters">
            <label className="graduation-search">
              <Search aria-hidden="true" size={18} />
              <input
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar aluno"
                type="search"
                value={search}
              />
            </label>

            <select
              aria-label="Filtrar por turma"
              onChange={(event) => setClassFilter(event.target.value)}
              value={classFilter}
            >
              <option value="all">Todas as turmas</option>
              {catalogs.classes
                .filter((academyClass) => academyClass.active)
                .map((academyClass) => (
                  <option key={academyClass.id} value={academyClass.id}>
                    {academyClass.name}
                  </option>
                ))}
            </select>

            <select
              aria-label="Filtrar por graduação"
              onChange={(event) => setGraduationFilter(event.target.value)}
              value={graduationFilter}
            >
              <option value="all">Todas as graduações</option>
              {catalogs.graduations
                .filter((graduation) => graduation.active)
                .map((graduation) => (
                  <option key={graduation.id} value={graduation.id}>
                    {graduation.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="graduation-student-list">
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => {
                const maxStudentGrade = getGraduationMaxGrade(
                  catalogs,
                  student.graduationId,
                )
                const canAddGrade =
                  Boolean(student.graduationId) &&
                  student.grade < maxStudentGrade

                return (
                  <article className="graduation-student" key={student.id}>
                    <div
                      className="graduation-student__avatar"
                      aria-hidden="true"
                    >
                      {student.initials}
                    </div>

                    <div className="graduation-student__identity">
                      <strong>{student.name}</strong>
                      <span>{getClassName(catalogs, student.classId)}</span>
                    </div>

                    <div className="graduation-student__rank">
                      <strong>
                        {getGraduationName(catalogs, student.graduationId)}
                      </strong>
                      <span>{getGradeLabel(student.grade)}</span>
                    </div>

                    <div className="graduation-student__progress">
                      <span>
                        {getGraduationProgressLabel(student, catalogs)}
                      </span>
                      <div
                        className="graduation-grade-track"
                        aria-hidden="true"
                      >
                        {Array.from({
                          length: Math.min(maxStudentGrade, 4),
                        }).map((_, index) => (
                          <i
                            className={
                              index < student.grade ? 'is-filled' : undefined
                            }
                            key={index}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      className="graduation-student__action"
                      onClick={() =>
                        openEvolution(
                          student,
                          canAddGrade ? student.grade + 1 : student.grade,
                        )
                      }
                      type="button"
                    >
                      {canAddGrade
                        ? `Registrar ${getGradeLabel(student.grade + 1)}`
                        : 'Revisar'}
                      <ChevronRight aria-hidden="true" size={17} />
                    </button>
                  </article>
                )
              })
            ) : (
              <div className="graduation-empty">
                <Search aria-hidden="true" size={24} />
                <strong>Nenhum aluno encontrado</strong>
                <span>Ajuste a busca ou os filtros.</span>
              </div>
            )}
          </div>
        </div>

        <aside className="graduation-history-panel">
          <div className="graduation-list-panel__heading">
            <div>
              <span>Histórico</span>
              <h2>Últimas evoluções</h2>
            </div>
            <History aria-hidden="true" size={20} />
          </div>

          {history.length > 0 ? (
            <div className="graduation-history-list">
              {history.slice(0, 8).map((entry) => {
                const student = students.find(
                  (item) => item.id === entry.studentId,
                )

                return (
                  <article key={entry.id}>
                    <div className="graduation-history-list__icon">
                      <CheckCircle2 aria-hidden="true" size={17} />
                    </div>
                    <div>
                      <strong>{student?.name ?? 'Aluno'}</strong>
                      <span>
                        {getGraduationName(catalogs, entry.graduationId)} •{' '}
                        {getGradeLabel(entry.grade)}
                      </span>
                    </div>
                    <time>{formatEventDate(entry.eventDate)}</time>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="graduation-history-empty">
              <History aria-hidden="true" size={23} />
              <strong>O histórico começa daqui para frente</strong>
              <span>
                O Tring não inventa datas antigas. As próximas evoluções ficarão
                registradas aqui.
              </span>
            </div>
          )}
        </aside>
      </section>

      {selectedStudent && (
        <div className="graduation-modal" role="presentation">
          <button
            aria-label="Fechar registro de evolução"
            className="graduation-modal__backdrop"
            onClick={closeEvolution}
            type="button"
          />

          <section
            aria-labelledby="graduation-modal-title"
            aria-modal="true"
            className="graduation-modal__panel"
            role="dialog"
          >
            <div className="graduation-modal__top">
              <div>
                <span>Registrar evolução</span>
                <h2 id="graduation-modal-title">{selectedStudent.name}</h2>
                <p>
                  Atual:{' '}
                  {getGraduationName(catalogs, selectedStudent.graduationId)} •{' '}
                  {getGradeLabel(selectedStudent.grade)}
                </p>
              </div>

              <button
                aria-label="Fechar"
                className="graduation-modal__close"
                disabled={saving}
                onClick={closeEvolution}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            {actionError && (
              <div className="graduation-alert">{actionError}</div>
            )}

            <label className="graduation-field">
              <span>Faixa / graduação</span>
              <select
                disabled={saving}
                onChange={(event) => {
                  const graduationId = event.target.value
                  const nextMaxGrade = getGraduationMaxGrade(
                    catalogs,
                    graduationId,
                  )
                  setDraft((current) => ({
                    ...current,
                    graduationId,
                    grade: Math.min(current.grade, nextMaxGrade),
                  }))
                }}
                value={draft.graduationId}
              >
                {visibleGraduations.map((graduation) => (
                  <option key={graduation.id} value={graduation.id}>
                    {graduation.name}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="graduation-grade-picker" disabled={saving}>
              <legend>Grau</legend>
              <div>
                {Array.from({ length: maxGrade + 1 }).map((_, grade) => (
                  <button
                    className={draft.grade === grade ? 'is-active' : ''}
                    key={grade}
                    onClick={() =>
                      setDraft((current) => ({ ...current, grade }))
                    }
                    type="button"
                  >
                    {grade === 0 ? 'Sem grau' : `${grade}º`}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="graduation-field">
              <span>Data da evolução</span>
              <div className="graduation-date-field">
                <CalendarDays aria-hidden="true" size={17} />
                <input
                  disabled={saving}
                  max={getLocalDateInputValue()}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      eventDate: event.target.value,
                    }))
                  }
                  type="date"
                  value={draft.eventDate}
                />
              </div>
            </label>

            <label className="graduation-field">
              <span>
                Observação <small>opcional</small>
              </span>
              <textarea
                disabled={saving}
                maxLength={300}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
                placeholder="Ex.: bom desempenho técnico, regularidade nos treinos..."
                rows={3}
                value={draft.note}
              />
            </label>

            <div className="graduation-modal__result">
              <span>Depois de salvar</span>
              <strong>
                {selectedGraduation?.name ?? 'Graduação'} •{' '}
                {getGradeLabel(draft.grade)}
              </strong>
              <ArrowRight aria-hidden="true" size={18} />
            </div>

            <div className="graduation-modal__actions">
              <Button
                disabled={saving}
                onClick={closeEvolution}
                variant="secondary"
              >
                Cancelar
              </Button>
              <Button
                disabled={saving || !draft.graduationId || !draft.eventDate}
                onClick={() => void handleSave()}
              >
                {saving ? 'Salvando...' : 'Registrar evolução'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default GraduationPage
