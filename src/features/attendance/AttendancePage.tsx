import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Search,
  ShieldCheck,
  UserRoundCheck,
  Users,
} from 'lucide-react'

import Button from '../../components/Button'
import type { AcademyCatalogs } from '../students/academyCatalogs'
import { getGraduationName } from '../students/academyCatalogs'
import type { Student } from '../students/studentsData'
import {
  formatClassSchedule,
  formatClassTime,
  getProfessorNames,
  type AttendanceCallData,
  type AttendanceHubData,
  type TodayAttendanceClass,
} from './attendanceData'
import './AttendancePage.css'

type AttendancePageProps = {
  mode: 'classes' | 'today'
  data: AttendanceHubData
  activeCall: AttendanceCallData | null
  catalogs: AcademyCatalogs
  error?: string
  loading?: boolean
  students: Student[]
  onStartCall: (academyClass: TodayAttendanceClass) => Promise<void>
  onCloseCall: () => void
  onTogglePresence: (studentId: string, present: boolean) => Promise<void>
  onMarkAllPresent: (studentIds: string[]) => Promise<void>
  onFinalizeCall: () => Promise<void>
}

function AttendancePage({
  mode,
  data,
  activeCall,
  catalogs,
  error = '',
  loading = false,
  students,
  onStartCall,
  onCloseCall,
  onTogglePresence,
  onMarkAllPresent,
  onFinalizeCall,
}: AttendancePageProps) {
  const [search, setSearch] = useState('')
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmFinish, setConfirmFinish] = useState(false)

  const activeClass = useMemo(
    () =>
      data.todayClasses.find((item) => item.id === activeCall?.classId) ?? null,
    [activeCall?.classId, data.todayClasses],
  )

  const activeStudents = useMemo(() => {
    if (!activeCall) return []

    return students
      .filter(
        (student) =>
          student.classId === activeCall.classId && student.status === 'Ativo',
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [activeCall, students])

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR')
    if (!term) return activeStudents

    return activeStudents.filter((student) =>
      student.name.toLocaleLowerCase('pt-BR').includes(term),
    )
  }, [activeStudents, search])

  const presentIds = useMemo(
    () => new Set(activeCall?.presentStudentIds ?? []),
    [activeCall?.presentStudentIds],
  )

  async function handleToggle(studentId: string) {
    if (!activeCall || activeCall.status === 'finalizada') return

    const present = presentIds.has(studentId)
    setBusyStudentId(studentId)
    setActionError('')

    try {
      await onTogglePresence(studentId, !present)
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível atualizar a presença.',
      )
    } finally {
      setBusyStudentId(null)
    }
  }

  async function handleMarkAll() {
    if (!activeCall || activeCall.status === 'finalizada') return

    setActionLoading(true)
    setActionError('')

    try {
      await onMarkAllPresent(activeStudents.map((student) => student.id))
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível marcar todos como presentes.',
      )
    } finally {
      setActionLoading(false)
    }
  }

  async function handleFinish() {
    setActionLoading(true)
    setActionError('')

    try {
      await onFinalizeCall()
      setConfirmFinish(false)
    } catch (requestError) {
      setActionError(
        requestError instanceof Error
          ? requestError.message
          : 'Não foi possível finalizar a chamada.',
      )
    } finally {
      setActionLoading(false)
    }
  }

  if (activeCall && activeClass) {
    const isFinished = activeCall.status === 'finalizada'
    const presentCount = activeCall.presentStudentIds.length
    const absentCount = isFinished
      ? activeCall.absentStudentIds.length
      : Math.max(activeStudents.length - presentCount, 0)

    return (
      <section className="attendance attendance--call">
        <div className="attendance-call__topbar">
          <button
            className="attendance-back"
            onClick={onCloseCall}
            type="button"
          >
            <ArrowLeft aria-hidden="true" size={19} />
            Voltar
          </button>

          <span
            className={`attendance-call__status ${isFinished ? 'is-finished' : ''}`}
          >
            {isFinished ? 'Chamada finalizada' : 'Chamada em andamento'}
          </span>
        </div>

        <header className="attendance-call__header">
          <div>
            <span className="attendance-eyebrow">{data.dateLabel}</span>
            <h1>{activeClass.name}</h1>
            <p>
              {formatClassTime(activeClass.todaySchedule.startTime)} •{' '}
              {getProfessorNames(activeClass.professors)}
            </p>
          </div>

          <div
            className="attendance-call__score"
            aria-label="Resumo da chamada"
          >
            <div>
              <strong>{presentCount}</strong>
              <span>presentes</span>
            </div>
            <div>
              <strong>{absentCount}</strong>
              <span>{isFinished ? 'faltas' : 'restantes'}</span>
            </div>
          </div>
        </header>

        {actionError && <div className="attendance-alert">{actionError}</div>}

        {isFinished ? (
          <div className="attendance-finished">
            <div className="attendance-finished__icon">
              <ShieldCheck aria-hidden="true" size={28} />
            </div>
            <div>
              <strong>Presenças salvas</strong>
              <span>
                {presentCount} presentes e {absentCount} faltas registradas.
              </span>
            </div>
          </div>
        ) : (
          <div className="attendance-call__controls">
            <label className="attendance-search">
              <Search aria-hidden="true" size={18} />
              <input
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar aluno"
                type="search"
                value={search}
              />
            </label>

            <button
              className="attendance-mark-all"
              disabled={actionLoading || activeStudents.length === 0}
              onClick={handleMarkAll}
              type="button"
            >
              <UserRoundCheck aria-hidden="true" size={18} />
              Todos presentes
            </button>
          </div>
        )}

        <div className="attendance-student-list">
          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => {
              const present = presentIds.has(student.id)
              const absent = activeCall.absentStudentIds.includes(student.id)
              const disabled = isFinished || busyStudentId === student.id

              return (
                <button
                  className={`attendance-student ${present ? 'is-present' : ''} ${absent ? 'is-absent' : ''}`}
                  disabled={disabled}
                  key={student.id}
                  onClick={() => void handleToggle(student.id)}
                  type="button"
                >
                  <span className="attendance-student__avatar">
                    {student.initials}
                  </span>

                  <span className="attendance-student__identity">
                    <strong>{student.name}</strong>
                    <span>
                      {getGraduationName(catalogs, student.graduationId)}
                      {student.grade > 0 ? ` • ${student.grade}º grau` : ''}
                    </span>
                  </span>

                  <span
                    className="attendance-student__check"
                    aria-hidden="true"
                  >
                    {present ? (
                      <Check size={21} strokeWidth={2.5} />
                    ) : absent ? (
                      'F'
                    ) : (
                      ''
                    )}
                  </span>
                </button>
              )
            })
          ) : (
            <div className="attendance-empty">
              <Users aria-hidden="true" size={24} />
              <strong>
                {search ? 'Nenhum aluno encontrado' : 'Turma sem alunos ativos'}
              </strong>
              <span>
                {search
                  ? 'Tente buscar por outro nome.'
                  : 'Quando houver alunos nessa turma, eles aparecerão aqui.'}
              </span>
            </div>
          )}
        </div>

        {!isFinished && (
          <div className="attendance-call__footer">
            {confirmFinish ? (
              <div className="attendance-confirm">
                <div>
                  <strong>Finalizar a chamada?</strong>
                  <span>
                    Quem não estiver marcado será registrado como falta.
                  </span>
                </div>
                <div className="attendance-confirm__actions">
                  <Button
                    disabled={actionLoading}
                    onClick={() => setConfirmFinish(false)}
                    variant="secondary"
                  >
                    Continuar chamada
                  </Button>
                  <Button
                    disabled={actionLoading}
                    onClick={() => void handleFinish()}
                  >
                    {actionLoading ? 'Finalizando...' : 'Sim, finalizar'}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <strong>{presentCount} presentes</strong>
                  <span>{absentCount} ainda não marcados</span>
                </div>
                <Button onClick={() => setConfirmFinish(true)}>
                  Finalizar chamada
                </Button>
              </>
            )}
          </div>
        )}
      </section>
    )
  }

  const showClasses = mode === 'classes'

  return (
    <section className="attendance">
      <header className="attendance-header">
        <div>
          <span className="attendance-eyebrow">
            {showClasses ? 'Rotina da academia' : 'Chamada rápida'}
          </span>
          <h1>{showClasses ? 'Turmas' : 'Aulas de hoje'}</h1>
          <p>
            {showClasses
              ? 'Horários, professores e alunos sem transformar a rotina em planilha.'
              : data.dateLabel || 'Agenda de hoje'}
          </p>
        </div>

        <div className="attendance-header__date">
          <CalendarDays aria-hidden="true" size={20} />
          <span>{data.dateLabel || 'Hoje'}</span>
        </div>
      </header>

      {error && <div className="attendance-alert">{error}</div>}

      {loading ? (
        <div className="attendance-empty">
          <Clock3 aria-hidden="true" size={24} />
          <strong>Carregando agenda...</strong>
        </div>
      ) : (
        <>
          <section className="attendance-today">
            <div className="attendance-section-heading">
              <div>
                <span>Hoje</span>
                <h2>
                  {data.todayClasses.length > 0
                    ? 'Próximas aulas'
                    : 'Agenda livre'}
                </h2>
              </div>
              <span className="attendance-section-heading__count">
                {data.todayClasses.length}
              </span>
            </div>

            {data.todayClasses.length > 0 ? (
              <div className="attendance-today__grid">
                {data.todayClasses.map((academyClass) => {
                  const call = academyClass.call
                  const finished = call?.status === 'finalizada'
                  const open = call?.status === 'aberta'

                  return (
                    <article
                      className="today-class-card"
                      key={academyClass.todaySchedule.id}
                    >
                      <div className="today-class-card__time">
                        {formatClassTime(academyClass.todaySchedule.startTime)}
                      </div>

                      <div className="today-class-card__body">
                        <strong>{academyClass.name}</strong>
                        <span>
                          {getProfessorNames(academyClass.professors)}
                        </span>
                        <span>
                          <Users aria-hidden="true" size={15} />
                          {academyClass.studentCount} alunos
                        </span>
                      </div>

                      {finished ? (
                        <button
                          className="today-class-card__action is-finished"
                          onClick={() => void onStartCall(academyClass)}
                          type="button"
                        >
                          <CheckCircle2 aria-hidden="true" size={17} />
                          {call.presentCount}/{call.totalCount} presentes
                        </button>
                      ) : (
                        <button
                          className="today-class-card__action"
                          onClick={() => void onStartCall(academyClass)}
                          type="button"
                        >
                          {open ? 'Continuar chamada' : 'Fazer chamada'}
                          <ChevronRight aria-hidden="true" size={18} />
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="attendance-empty attendance-empty--compact">
                <CalendarDays aria-hidden="true" size={24} />
                <strong>Nenhuma aula programada para hoje</strong>
                <span>A agenda semanal continua disponível abaixo.</span>
              </div>
            )}
          </section>

          {showClasses && (
            <section className="attendance-all-classes">
              <div className="attendance-section-heading">
                <div>
                  <span>Semana</span>
                  <h2>Todas as turmas</h2>
                </div>
                <span className="attendance-section-heading__count">
                  {data.classes.length}
                </span>
              </div>

              <div className="class-overview-grid">
                {data.classes.map((academyClass) => (
                  <article
                    className="class-overview-card"
                    key={academyClass.id}
                  >
                    <div className="class-overview-card__top">
                      <div>
                        <strong>{academyClass.name}</strong>
                        <span>
                          {getProfessorNames(academyClass.professors)}
                        </span>
                      </div>
                      <span className="class-overview-card__students">
                        {academyClass.studentCount}
                        <small>alunos</small>
                      </span>
                    </div>

                    <div className="class-overview-card__schedule">
                      <Clock3 aria-hidden="true" size={17} />
                      <span>{formatClassSchedule(academyClass.schedules)}</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  )
}

export default AttendancePage
