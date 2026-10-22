import { useMemo, useState } from 'react'

import {
  ChevronRight,
  CircleDollarSign,
  GraduationCap,
  MoreHorizontal,
  Phone,
  Search,
  UserRoundPlus,
  UserRoundX,
  Users,
} from 'lucide-react'

import Button from '../../components/Button'
import {
  getClassName,
  getGraduationName,
  getModalityName,
  type AcademyCatalogs,
} from './academyCatalogs'
import type { Student } from './studentsData'
import './StudentsPage.css'

type StudentFilter = 'Todos' | 'Ativos' | 'Em atraso' | 'Sem turma'

const filters: StudentFilter[] = ['Todos', 'Ativos', 'Em atraso', 'Sem turma']

function getFinanceClass(finance: Student['finance']) {
  if (finance === 'Em atraso') return 'danger'
  if (finance === 'Vence hoje') return 'warning'
  if (finance === 'Em dia') return 'success'
  return 'neutral'
}

type StudentsPageProps = {
  catalogs: AcademyCatalogs
  students: Student[]
  notice?: string
  onCreateStudent: () => void
  onOpenStudent: (student: Student) => void
}

function StudentsPage({
  catalogs,
  students,
  notice,
  onCreateStudent,
  onOpenStudent,
}: StudentsPageProps) {
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<StudentFilter>('Todos')
  const [classFilter, setClassFilter] = useState('all')

  const classes = useMemo(
    () => catalogs.classes.filter((academyClass) => academyClass.active),
    [catalogs.classes],
  )

  const metrics = useMemo(() => {
    const now = new Date()

    return {
      active: students.filter((student) => student.status === 'Ativo').length,
      overdue: students.filter((student) => student.finance === 'Em atraso')
        .length,
      withoutClass: students.filter((student) => student.classId === null)
        .length,
      newThisMonth: students.filter((student) => {
        const createdAt = new Date(student.createdAt)
        return (
          createdAt.getFullYear() === now.getFullYear() &&
          createdAt.getMonth() === now.getMonth()
        )
      }).length,
    }
  }, [students])

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR')

    return students.filter((student) => {
      const matchesQuery =
        !normalizedQuery ||
        student.name.toLocaleLowerCase('pt-BR').includes(normalizedQuery) ||
        student.phone.includes(normalizedQuery)

      const matchesQuickFilter =
        activeFilter === 'Todos' ||
        (activeFilter === 'Ativos' && student.status === 'Ativo') ||
        (activeFilter === 'Em atraso' && student.finance === 'Em atraso') ||
        (activeFilter === 'Sem turma' && student.classId === null)

      const matchesClass =
        classFilter === 'all' || student.classId === classFilter

      return matchesQuery && matchesQuickFilter && matchesClass
    })
  }, [activeFilter, classFilter, query, students])

  return (
    <section className="students-page">
      <header className="students-page__heading">
        <div>
          <span className="students-page__eyebrow">Gestão de alunos</span>
          <h1>Alunos</h1>
          <p>
            Encontre rápido quem precisa da sua atenção e acompanhe a situação
            de cada aluno.
          </p>
        </div>

        <Button className="students-page__create" onClick={onCreateStudent}>
          <UserRoundPlus aria-hidden="true" size={18} />
          Novo aluno
        </Button>
      </header>

      <section className="student-metrics" aria-label="Resumo dos alunos">
        <article className="student-metric student-metric--featured">
          <div className="student-metric__icon">
            <Users aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>{metrics.active}</strong>
            <span>Alunos ativos</span>
          </div>
          <small>Base atual</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon student-metric__icon--danger">
            <CircleDollarSign aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>{metrics.overdue}</strong>
            <span>Em atraso</span>
          </div>
          <small>Financeiro será conectado na próxima etapa</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon">
            <UserRoundX aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>{metrics.withoutClass}</strong>
            <span>Sem turma</span>
          </div>
          <small>Vínculo pendente</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon">
            <UserRoundPlus aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>{metrics.newThisMonth}</strong>
            <span>Novos no mês</span>
          </div>
          <small>Entraram neste mês</small>
        </article>
      </section>

      {notice && (
        <div className="students-notice" role="status">
          <UserRoundPlus aria-hidden="true" size={16} />
          {notice}
        </div>
      )}

      <section className="students-workspace">
        <div className="students-toolbar">
          <label className="students-search">
            <Search aria-hidden="true" size={18} />
            <input
              aria-label="Buscar aluno"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome ou WhatsApp..."
              type="search"
              value={query}
            />
          </label>

          <label className="students-select">
            <span className="sr-only">Filtrar por turma</span>
            <select
              aria-label="Filtrar por turma"
              onChange={(event) => setClassFilter(event.target.value)}
              value={classFilter}
            >
              <option value="all">Todas as turmas</option>
              {classes.map((academyClass) => (
                <option key={academyClass.id} value={academyClass.id}>
                  {academyClass.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="students-filter-row">
          <div className="students-filters" aria-label="Filtros rápidos">
            {filters.map((filter) => (
              <button
                className={`students-filter ${
                  activeFilter === filter ? 'students-filter--active' : ''
                }`}
                key={filter}
                onClick={() => setActiveFilter(filter)}
                type="button"
              >
                {filter}
              </button>
            ))}
          </div>

          <span className="students-result-count">
            {filteredStudents.length}{' '}
            {filteredStudents.length === 1
              ? 'aluno exibido'
              : 'alunos exibidos'}
          </span>
        </div>

        <div className="students-list">
          <div className="students-list__header" aria-hidden="true">
            <span>Aluno</span>
            <span>Turma</span>
            <span>Graduação</span>
            <span>Frequência</span>
            <span>Financeiro</span>
            <span />
          </div>

          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => (
              <article className="student-row" key={student.id}>
                <div className="student-row__person">
                  <div className="student-avatar">{student.initials}</div>
                  <div>
                    <strong>{student.name}</strong>
                    <span>
                      <Phone aria-hidden="true" size={12} />
                      {student.phone}
                    </span>
                  </div>
                </div>

                <div className="student-row__detail student-row__class">
                  <span className="student-row__mobile-label">Turma</span>
                  <strong>{getClassName(catalogs, student.classId)}</strong>
                  <span>{student.status}</span>
                </div>

                <div className="student-row__detail">
                  <span className="student-row__mobile-label">Graduação</span>
                  <strong>
                    {getGraduationName(catalogs, student.graduationId)}
                  </strong>
                  <span className="student-row__icon-label">
                    <GraduationCap aria-hidden="true" size={13} />
                    {getModalityName(catalogs, student.modalityId)}
                  </span>
                </div>

                <div className="student-row__detail student-row__attendance">
                  <span className="student-row__mobile-label">Frequência</span>
                  <strong>{student.attendance}</strong>
                  <span>Últimos 30 dias</span>
                </div>

                <div className="student-row__finance">
                  <span className="student-row__mobile-label">Financeiro</span>
                  <span
                    className={`student-finance student-finance--${getFinanceClass(
                      student.finance,
                    )}`}
                  >
                    <span aria-hidden="true" />
                    {student.finance}
                  </span>
                </div>

                <div className="student-row__actions">
                  <button
                    aria-label={`Mais ações para ${student.name}`}
                    className="student-row__more"
                    type="button"
                  >
                    <MoreHorizontal aria-hidden="true" size={18} />
                  </button>

                  <button
                    aria-label={`Abrir ficha de ${student.name}`}
                    className="student-row__open"
                    onClick={() => onOpenStudent(student)}
                    type="button"
                  >
                    <ChevronRight aria-hidden="true" size={18} />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="students-empty">
              <Search aria-hidden="true" size={24} />
              <strong>Nenhum aluno encontrado</strong>
              <span>
                {students.length === 0
                  ? 'Cadastre o primeiro aluno da academia.'
                  : 'Tente ajustar a busca ou os filtros.'}
              </span>
            </div>
          )}
        </div>
      </section>
    </section>
  )
}

export default StudentsPage
