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
import './StudentsPage.css'

type StudentFilter = 'Todos' | 'Ativos' | 'Em atraso' | 'Sem turma'
type FinanceStatus = 'Em dia' | 'Em atraso' | 'Vence hoje'
type StudentStatus = 'Ativo' | 'Inativo'

export type Student = {
  id: number
  name: string
  initials: string
  phone: string
  className: string
  belt: string
  finance: FinanceStatus
  status: StudentStatus
  attendance: string
}

const students: Student[] = [
  {
    id: 1,
    name: 'Bruno Ferreira',
    initials: 'BF',
    phone: '(31) 99942-1180',
    className: 'Adulto Noite',
    belt: 'Faixa azul',
    finance: 'Em dia',
    status: 'Ativo',
    attendance: '82%',
  },
  {
    id: 2,
    name: 'João Martins',
    initials: 'JM',
    phone: '(31) 98836-2741',
    className: 'Adulto Noite',
    belt: 'Faixa branca',
    finance: 'Em atraso',
    status: 'Ativo',
    attendance: '68%',
  },
  {
    id: 3,
    name: 'Ana Lima',
    initials: 'AL',
    phone: '(31) 99715-9032',
    className: 'Feminino',
    belt: 'Faixa roxa',
    finance: 'Em dia',
    status: 'Ativo',
    attendance: '91%',
  },
  {
    id: 4,
    name: 'Lucas Almeida',
    initials: 'LA',
    phone: '(31) 99204-6157',
    className: 'Juvenil',
    belt: 'Faixa amarela',
    finance: 'Vence hoje',
    status: 'Ativo',
    attendance: '76%',
  },
  {
    id: 5,
    name: 'Mariana Costa',
    initials: 'MC',
    phone: '(31) 99148-7720',
    className: 'Sem turma',
    belt: 'Faixa branca',
    finance: 'Em dia',
    status: 'Ativo',
    attendance: '—',
  },
  {
    id: 6,
    name: 'Pedro Henrique',
    initials: 'PH',
    phone: '(31) 98423-5098',
    className: 'Adulto Manhã',
    belt: 'Faixa azul',
    finance: 'Em atraso',
    status: 'Ativo',
    attendance: '71%',
  },
  {
    id: 7,
    name: 'Rafael Souza',
    initials: 'RS',
    phone: '(31) 99632-4410',
    className: 'Sem turma',
    belt: 'Faixa branca',
    finance: 'Em dia',
    status: 'Ativo',
    attendance: '—',
  },
  {
    id: 8,
    name: 'Camila Ribeiro',
    initials: 'CR',
    phone: '(31) 98651-2284',
    className: 'Feminino',
    belt: 'Faixa azul',
    finance: 'Em dia',
    status: 'Inativo',
    attendance: '54%',
  },
]

const filters: StudentFilter[] = ['Todos', 'Ativos', 'Em atraso', 'Sem turma']

function getFinanceClass(finance: FinanceStatus) {
  if (finance === 'Em atraso') return 'danger'
  if (finance === 'Vence hoje') return 'warning'
  return 'success'
}

type StudentsPageProps = {
  onOpenStudent: (student: Student) => void
}

function StudentsPage({ onOpenStudent }: StudentsPageProps) {
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<StudentFilter>('Todos')
  const [classFilter, setClassFilter] = useState('Todas as turmas')

  const classes = useMemo(
    () => [
      'Todas as turmas',
      ...Array.from(
        new Set(students.map((student) => student.className)),
      ).filter((className) => className !== 'Sem turma'),
    ],
    [],
  )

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
        (activeFilter === 'Sem turma' && student.className === 'Sem turma')

      const matchesClass =
        classFilter === 'Todas as turmas' || student.className === classFilter

      return matchesQuery && matchesQuickFilter && matchesClass
    })
  }, [activeFilter, classFilter, query])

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

        <Button className="students-page__create">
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
            <strong>84</strong>
            <span>Alunos ativos</span>
          </div>
          <small>Base atual</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon student-metric__icon--danger">
            <CircleDollarSign aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>8</strong>
            <span>Em atraso</span>
          </div>
          <small>Precisam de atenção</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon">
            <UserRoundX aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>6</strong>
            <span>Sem turma</span>
          </div>
          <small>Vínculo pendente</small>
        </article>

        <article className="student-metric">
          <div className="student-metric__icon">
            <UserRoundPlus aria-hidden="true" size={19} />
          </div>
          <div>
            <strong>3</strong>
            <span>Novos no mês</span>
          </div>
          <small>Entraram em outubro</small>
        </article>
      </section>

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
              {classes.map((className) => (
                <option key={className} value={className}>
                  {className}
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
                  <strong>{student.className}</strong>
                  <span>{student.status}</span>
                </div>

                <div className="student-row__detail">
                  <span className="student-row__mobile-label">Graduação</span>
                  <strong>{student.belt}</strong>
                  <span className="student-row__icon-label">
                    <GraduationCap aria-hidden="true" size={13} />
                    Jiu-jitsu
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
              <span>Tente ajustar a busca ou os filtros.</span>
            </div>
          )}
        </div>
      </section>
    </section>
  )
}

export default StudentsPage
