import { useEffect, useState } from 'react'

import type { User } from '@supabase/supabase-js'

import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MoreHorizontal,
  Plus,
  Trophy,
  Users,
  WalletCards,
  X,
} from 'lucide-react'

import Button from '../components/Button'
import Card from '../components/Card'
import { BRAND } from '../config/brand'
import LoginPage from '../features/auth/LoginPage'
import StudentCreatePage from '../features/students/StudentCreatePage'
import StudentDetailPage from '../features/students/StudentDetailPage'
import StudentsPage from '../features/students/StudentsPage'
import { emptyAcademyCatalogs } from '../features/students/academyCatalogs'
import type { Student } from '../features/students/studentsData'
import {
  createStudent,
  loadAcademyCatalogs,
  loadAcademySession,
  loadStudents,
  updateStudent,
  type AcademySession,
} from '../features/students/studentsRepository'
import { supabase, supabaseConfigured } from '../lib/supabase'
import './App.css'

type AppSection = 'dashboard' | 'students' | 'student-detail' | 'student-create'

const menuGroups = [
  {
    label: 'Gestão',
    items: [
      {
        label: 'Visão geral',
        icon: LayoutDashboard,
        section: 'dashboard' as const,
      },
      { label: 'Alunos', icon: Users, section: 'students' as const },
      { label: 'Financeiro', icon: WalletCards },
      { label: 'Turmas', icon: CalendarDays },
      { label: 'Chamada', icon: ClipboardCheck },
    ],
  },
  {
    label: 'Academia',
    items: [
      { label: 'Graduação', icon: GraduationCap },
      { label: 'Ranking', icon: Trophy },
      { label: 'Comunicados', icon: Megaphone },
    ],
  },
]

const attentionItems = [
  {
    title: '8 alunos estão em atraso',
    description: 'R$ 780 em mensalidades pendentes',
    action: 'Ver alunos',
    type: 'danger',
  },
  {
    title: '3 mensalidades vencem hoje',
    description: 'Vale conferir antes do fim do dia',
    action: 'Ver cobranças',
    type: 'warning',
  },
  {
    title: '2 pagamentos precisam de revisão',
    description: 'Aguardando confirmação manual',
    action: 'Revisar',
    type: 'neutral',
  },
]

const recentPayments = [
  {
    name: 'João Silva',
    description: 'Pix • hoje, 08:42',
    value: 'R$ 90',
  },
  {
    name: 'Mariana Costa',
    description: 'Dinheiro • ontem, 19:18',
    value: 'R$ 90',
  },
  {
    name: 'Pedro Henrique',
    description: 'Pix • ontem, 17:05',
    value: 'R$ 90',
  },
]

function getGreeting() {
  const hour = new Date().getHours()

  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'

  return 'Boa noite'
}

function getCurrentDate() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
}

function getDisplayName(user: User | null) {
  const metadataName = user?.user_metadata?.nome

  if (typeof metadataName === 'string' && metadataName.trim()) {
    return metadataName.trim()
  }

  const emailName = user?.email?.split('@')[0]
  if (!emailName) return 'usuário'

  return emailName.charAt(0).toUpperCase() + emailName.slice(1)
}

function getRoleLabel(role: string) {
  const labels: Record<string, string> = {
    proprietario: 'Proprietário',
    administrador: 'Administrador',
    professor: 'Professor',
    aluno: 'Aluno',
  }

  return labels[role] ?? role
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard')
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!supabaseConfigured)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [academySession, setAcademySession] = useState<AcademySession | null>(
    null,
  )
  const [catalogs, setCatalogs] = useState(emptyAcademyCatalogs)
  const [students, setStudents] = useState<Student[]>([])
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  )
  const [studentsNotice, setStudentsNotice] = useState('')

  const selectedStudent =
    selectedStudentId === null
      ? null
      : (students.find((student) => student.id === selectedStudentId) ?? null)

  const displayName = getDisplayName(user)
  const activeStudentsCount = students.filter(
    (student) => student.status === 'Ativo',
  ).length

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return

    let mounted = true

    void supabase.auth
      .getSession()
      .then(({ data }: { data: { session: { user: User } | null } }) => {
        if (!mounted) return
        setUser(data.session?.user ?? null)
        setAuthReady(true)
      })

    const { data } = supabase.auth.onAuthStateChange(
      (_event: string, session: { user: User } | null) => {
        if (!mounted) return
        setUser(session?.user ?? null)
        setAuthReady(true)

        if (!session) {
          setAcademySession(null)
          setCatalogs(emptyAcademyCatalogs)
          setStudents([])
        }
      },
    )

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!authReady || !user) return

    const currentUser = user
    let cancelled = false

    async function loadAuthenticatedData() {
      setDataLoading(true)
      setDataError('')

      try {
        const session = await loadAcademySession(currentUser.id)
        const [nextCatalogs, nextStudents] = await Promise.all([
          loadAcademyCatalogs(session.academyId),
          loadStudents(session.academyId),
        ])

        if (cancelled) return

        setAcademySession(session)
        setCatalogs(nextCatalogs)
        setStudents(nextStudents)
      } catch (error) {
        if (cancelled) return
        setDataError(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os dados da academia.',
        )
      } finally {
        if (!cancelled) setDataLoading(false)
      }
    }

    void loadAuthenticatedData()

    return () => {
      cancelled = true
    }
  }, [authReady, user])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [activeSection])

  async function handleLogin(email: string, password: string) {
    if (!supabase) {
      setAuthError('Configure o Supabase antes de entrar.')
      return
    }

    setAuthLoading(true)
    setAuthError('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setAuthError('E-mail ou senha inválidos, ou acesso indisponível.')
    }

    setAuthLoading(false)
  }

  async function handleLogout() {
    if (!supabase) return

    await supabase.auth.signOut()
    setMenuOpen(false)
    setActiveSection('dashboard')
    setSelectedStudentId(null)
    setStudentsNotice('')
  }

  function handleOpenStudent(student: Student) {
    setStudentsNotice('')
    setSelectedStudentId(student.id)
    setActiveSection('student-detail')
  }

  function handleOpenCreateStudent() {
    setStudentsNotice('')
    setActiveSection('student-create')
  }

  async function handleUpdateStudent(updatedStudent: Student) {
    if (!academySession) {
      throw new Error('Academia não carregada.')
    }

    const savedStudent = await updateStudent(
      academySession.academyId,
      updatedStudent,
    )

    setStudents((currentStudents) =>
      currentStudents.map((student) =>
        student.id === savedStudent.id ? savedStudent : student,
      ),
    )

    return savedStudent
  }

  async function handleCreateStudent(
    studentData: Omit<Student, 'id' | 'createdAt'>,
  ) {
    if (!academySession) {
      throw new Error('Academia não carregada.')
    }

    const newStudent = await createStudent(
      academySession.academyId,
      studentData,
    )

    setStudents((currentStudents) => [newStudent, ...currentStudents])
    setSelectedStudentId(newStudent.id)
    setStudentsNotice(`${newStudent.name} foi cadastrado no Tring.`)
    setActiveSection('students')
  }

  function handleBackToStudents() {
    setActiveSection('students')
  }

  if (!authReady) {
    return <div className="app-state-screen">Carregando Tring...</div>
  }

  if (!supabaseConfigured) {
    return <LoginPage configurationMissing onLogin={async () => undefined} />
  }

  if (!user) {
    return (
      <LoginPage
        error={authError}
        loading={authLoading}
        onLogin={handleLogin}
      />
    )
  }

  if (dataLoading) {
    return <div className="app-state-screen">Carregando sua academia...</div>
  }

  if (dataError || !academySession) {
    return (
      <div className="app-state-screen app-state-screen--error">
        <strong>Não foi possível abrir a academia</strong>
        <span>{dataError || 'Vínculo com a academia não encontrado.'}</span>
        <Button onClick={handleLogout} variant="secondary">
          Sair
        </Button>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <button
        aria-label="Fechar menu"
        className={`drawer-overlay ${
          menuOpen ? 'drawer-overlay--visible' : ''
        }`}
        onClick={() => setMenuOpen(false)}
        tabIndex={menuOpen ? 0 : -1}
        type="button"
      />

      <aside
        className={`sidebar ${menuOpen ? 'sidebar--open' : ''}`}
        id="main-navigation"
      >
        <div className="sidebar__header">
          <div className="brand">
            <div className="brand__mark" aria-hidden="true">
              {BRAND.mark}
            </div>

            <div className="brand__text">
              <strong>{BRAND.name}</strong>
              <span>{BRAND.tagline}</span>
            </div>
          </div>

          <button
            aria-label="Fechar menu"
            className="sidebar__close"
            onClick={() => setMenuOpen(false)}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>

        <div className="sidebar__content">
          {menuGroups.map((group) => (
            <div className="sidebar__group" key={group.label}>
              <span className="sidebar__label">{group.label}</span>

              <nav aria-label={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon

                  return (
                    <button
                      className={`sidebar__item ${
                        item.section === activeSection ||
                        (item.section === 'students' &&
                          (activeSection === 'student-detail' ||
                            activeSection === 'student-create'))
                          ? 'sidebar__item--active'
                          : ''
                      }`}
                      key={item.label}
                      onClick={() => {
                        if (item.section) {
                          setActiveSection(item.section)
                        }
                        setMenuOpen(false)
                      }}
                      type="button"
                    >
                      <Icon aria-hidden="true" size={18} strokeWidth={1.8} />

                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="sidebar__footer">
          <div className="academy-avatar">
            {academySession.academyName.slice(0, 2).toUpperCase()}
          </div>

          <div>
            <strong>{academySession.academyName}</strong>
            <span>{getRoleLabel(academySession.role)}</span>
          </div>

          <button
            aria-label="Sair do Tring"
            className="sidebar__logout"
            onClick={handleLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={17} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="app-header">
          <div className="app-header__left">
            <button
              aria-controls="main-navigation"
              aria-expanded={menuOpen}
              aria-label="Abrir menu"
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" size={20} />
            </button>

            <div className="app-wordmark">
              <div className="app-wordmark__mark" aria-hidden="true">
                {BRAND.mark}
              </div>

              <strong>{BRAND.name}</strong>
            </div>
          </div>

          {activeSection !== 'student-create' && (
            <Button
              className="app-header__new-student"
              onClick={handleOpenCreateStudent}
            >
              <Plus aria-hidden="true" size={18} />
              Novo aluno
            </Button>
          )}
        </header>

        {activeSection === 'students' ? (
          <StudentsPage
            catalogs={catalogs}
            notice={studentsNotice}
            onCreateStudent={handleOpenCreateStudent}
            onOpenStudent={handleOpenStudent}
            students={students}
          />
        ) : activeSection === 'student-create' ? (
          <StudentCreatePage
            catalogs={catalogs}
            onCancel={handleBackToStudents}
            onCreateStudent={handleCreateStudent}
          />
        ) : activeSection === 'student-detail' && selectedStudent ? (
          <StudentDetailPage
            catalogs={catalogs}
            onBack={handleBackToStudents}
            onUpdateStudent={handleUpdateStudent}
            student={selectedStudent}
          />
        ) : (
          <>
            <header className="topbar">
              <div>
                <span className="page-label">Visão geral</span>
                <h1>
                  {getGreeting()}, {displayName}
                </h1>
                <p className="current-date">{getCurrentDate()}</p>
              </div>
            </header>

            <section className="hero-grid">
              <Card className="receivable-card">
                <div className="receivable-card__top">
                  <span>A receber em outubro</span>

                  <CircleDollarSign
                    aria-hidden="true"
                    size={24}
                    strokeWidth={1.8}
                  />
                </div>

                <strong className="receivable-card__value">R$ 2.148</strong>

                <div className="receivable-card__bottom">
                  <span>22 mensalidades pendentes</span>

                  <button type="button">
                    Ver financeiro
                    <ArrowRight aria-hidden="true" size={16} />
                  </button>
                </div>
              </Card>

              <Card className="overdue-card">
                <div className="overdue-card__icon">
                  <AlertCircle aria-hidden="true" size={21} />
                </div>

                <div>
                  <span className="overdue-card__label">Em atraso</span>
                  <strong>8 alunos</strong>
                  <p>R$ 780 pendentes</p>
                </div>

                <button
                  aria-label="Ver alunos em atraso"
                  onClick={() => setActiveSection('students')}
                  type="button"
                >
                  <ArrowRight size={18} />
                </button>
              </Card>
            </section>

            <section className="month-summary">
              <div>
                <span>Recebido no mês</span>
                <strong>R$ 5.720</strong>
              </div>

              <div>
                <span>Alunos ativos</span>
                <strong>{activeStudentsCount}</strong>
              </div>

              <div>
                <span>recebido</span>
                <strong>73%</strong>
              </div>

              <div className="month-summary__progress">
                <div>
                  <span>previsto em outubro</span>
                  <strong>R$ 7.868</strong>
                </div>

                <div className="progress">
                  <div className="progress__bar" />
                </div>
              </div>
            </section>

            <div className="dashboard-columns">
              <div className="dashboard-main">
                <Card className="attention-card">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Prioridades</span>
                      <h2>Precisa da sua atenção</h2>
                    </div>

                    <span className="section-count">3</span>
                  </div>

                  <div className="attention-list">
                    {attentionItems.map((item) => (
                      <div className="attention-item" key={item.title}>
                        <div
                          className={`attention-item__indicator attention-item__indicator--${item.type}`}
                        />

                        <div className="attention-item__content">
                          <strong>{item.title}</strong>
                          <span>{item.description}</span>
                        </div>

                        <button
                          onClick={() => {
                            if (item.action === 'Ver alunos') {
                              setActiveSection('students')
                            }
                          }}
                          type="button"
                        >
                          {item.action}
                          <ArrowRight aria-hidden="true" size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="payments-card">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Financeiro</span>
                      <h2>Recebimentos recentes</h2>
                    </div>

                    <button className="text-action" type="button">
                      Ver todos
                      <ArrowRight aria-hidden="true" size={15} />
                    </button>
                  </div>

                  <div className="payment-list">
                    {recentPayments.map((payment) => (
                      <div className="payment-item" key={payment.name}>
                        <div className="payment-item__status">
                          <CheckCircle2
                            aria-hidden="true"
                            size={19}
                            strokeWidth={2}
                          />
                        </div>

                        <div className="payment-item__person">
                          <strong>{payment.name}</strong>
                          <span>{payment.description}</span>
                        </div>

                        <strong className="payment-item__value">
                          {payment.value}
                        </strong>

                        <span className="payment-item__badge">Pago</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <aside className="dashboard-side">
                <Card className="today-card">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Agenda</span>
                      <h2>Hoje</h2>
                    </div>

                    <CalendarDays
                      aria-hidden="true"
                      className="today-card__calendar"
                      size={21}
                    />
                  </div>

                  <div className="today-list">
                    <div className="today-item">
                      <span className="today-item__time">19:00</span>

                      <div>
                        <strong>Turma Adulto</strong>
                        <span>18 alunos matriculados</span>
                      </div>
                    </div>

                    <div className="today-item">
                      <span className="today-item__time">Hoje</span>

                      <div>
                        <strong>3 vencimentos</strong>
                        <span>Mensalidades para acompanhar</span>
                      </div>
                    </div>
                  </div>

                  <button className="today-card__action" type="button">
                    <ClipboardCheck aria-hidden="true" size={17} />
                    Fazer chamada
                  </button>
                </Card>

                <Card className="quick-payment">
                  <div>
                    <CircleDollarSign aria-hidden="true" size={22} />
                  </div>

                  <strong>Recebeu uma mensalidade?</strong>
                  <span>Registre o pagamento em poucos segundos.</span>

                  <Button>Registrar pagamento</Button>
                </Card>
              </aside>
            </div>
          </>
        )}
      </main>

      <nav className="mobile-nav" aria-label="Navegação principal">
        <button
          className={`mobile-nav__item ${
            activeSection === 'dashboard' ? 'mobile-nav__item--active' : ''
          }`}
          onClick={() => setActiveSection('dashboard')}
          type="button"
        >
          <LayoutDashboard aria-hidden="true" size={20} />
          <span>Início</span>
        </button>

        <button
          className={`mobile-nav__item ${
            activeSection === 'students' ||
            activeSection === 'student-detail' ||
            activeSection === 'student-create'
              ? 'mobile-nav__item--active'
              : ''
          }`}
          onClick={() => setActiveSection('students')}
          type="button"
        >
          <Users aria-hidden="true" size={20} />
          <span>Alunos</span>
        </button>

        <button className="mobile-nav__item" type="button">
          <WalletCards aria-hidden="true" size={20} />
          <span>Financeiro</span>
        </button>

        <button
          className="mobile-nav__item"
          onClick={() => setMenuOpen(true)}
          type="button"
        >
          <MoreHorizontal aria-hidden="true" size={20} />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  )
}

export default App
