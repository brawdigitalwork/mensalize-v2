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
  UserRoundCheck,
  Plus,
  Trophy,
  Users,
  WalletCards,
  X,
} from 'lucide-react'

import Button from '../components/Button'
import Card from '../components/Card'
import { BRAND } from '../config/brand'
import AttendancePage from '../features/attendance/AttendancePage'
import ProfessorDashboard from '../features/attendance/ProfessorDashboard'
import {
  applyAttendanceToStudents,
  emptyAttendanceHub,
  type AttendanceCallData,
  type AttendanceHubData,
  type StudentAttendanceSummary,
  type TodayAttendanceClass,
} from '../features/attendance/attendanceData'
import {
  finalizeAttendanceCall,
  loadAttendanceCall,
  loadAttendanceHub,
  loadStudentAttendanceSummaries,
  markAllStudentsPresent,
  setStudentPresence,
  startOrResumeAttendanceCall,
} from '../features/attendance/attendanceRepository'
import LoginPage from '../features/auth/LoginPage'
import InviteAcceptancePage from '../features/invitations/InviteAcceptancePage'
import UsernameActivationPage from '../features/invitations/UsernameActivationPage'
import {
  activateUsernameInvitation,
  clearUsernameInvitation,
  readUsernameInvitation,
  usernameToEmail,
} from '../features/invitations/usernameAccess'
import {
  acceptStudentInvitation,
  clearPendingInvitation,
  readPendingInvitation,
} from '../features/invitations/inviteRepository'
import GraduationPage from '../features/graduation/GraduationPage'
import {
  applyGraduationToStudents,
  type GraduationHistoryEntry,
  type GraduationUpdateInput,
} from '../features/graduation/graduationData'
import {
  loadGraduationHistory,
  registerGraduationEvolution,
} from '../features/graduation/graduationRepository'
import FinancePage from '../features/finance/FinancePage'
import StudentPortalPage from '../features/student-portal/StudentPortalPage'
import type { StudentPortalData } from '../features/student-portal/studentPortalData'
import { loadStudentPortal } from '../features/student-portal/studentPortalRepository'
import {
  applyFinanceToStudents,
  emptyFinanceDashboard,
  formatCurrency,
  formatPaymentDateTime,
  getFinanceSummary,
  getPaymentMethodLabel,
  type FinanceCharge,
  type FinanceDashboardData,
  type PaymentMethod,
  type StudentFinanceData,
} from '../features/finance/financeData'
import {
  loadFinanceDashboard,
  loadStudentFinance,
  registerPayment,
} from '../features/finance/financeRepository'
import TeacherFirstAccessPage from '../features/teachers/TeacherFirstAccessPage'
import TeachersPage from '../features/teachers/TeachersPage'
import {
  inviteTeacherByEmail,
  loadTeachers,
  saveTeacher,
  type Teacher,
  type TeacherInput,
} from '../features/teachers/teachersRepository'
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

type AppSection =
  | 'dashboard'
  | 'students'
  | 'student-detail'
  | 'student-create'
  | 'finance'
  | 'classes'
  | 'attendance'
  | 'graduation'
  | 'teachers'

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
      {
        label: 'Professores',
        icon: UserRoundCheck,
        section: 'teachers' as const,
      },
      { label: 'Financeiro', icon: WalletCards, section: 'finance' as const },
      { label: 'Turmas', icon: CalendarDays, section: 'classes' as const },
      {
        label: 'Chamada',
        icon: ClipboardCheck,
        section: 'attendance' as const,
      },
    ],
  },
  {
    label: 'Academia',
    items: [
      {
        label: 'Graduação',
        icon: GraduationCap,
        section: 'graduation' as const,
      },
      { label: 'Ranking', icon: Trophy, section: undefined },
      { label: 'Comunicados', icon: Megaphone, section: undefined },
    ],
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
  const [teacherFirstAccess, setTeacherFirstAccess] = useState(
    () =>
      new URL(window.location.href).searchParams.get('teacher_access') === '1',
  )
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard')
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!supabaseConfigured)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [pendingInvite, setPendingInvite] = useState(readPendingInvitation)
  const [pendingUsernameInvite, setPendingUsernameInvite] = useState(
    readUsernameInvitation,
  )
  const [inviteClaimError, setInviteClaimError] = useState('')
  const [academySession, setAcademySession] = useState<AcademySession | null>(
    null,
  )
  const [catalogs, setCatalogs] = useState(emptyAcademyCatalogs)
  const [students, setStudents] = useState<Student[]>([])
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [teachersLoading, setTeachersLoading] = useState(false)
  const [teachersError, setTeachersError] = useState('')
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  )
  const [studentsNotice, setStudentsNotice] = useState('')
  const [financeDashboard, setFinanceDashboard] =
    useState<FinanceDashboardData>(emptyFinanceDashboard)
  const [financeError, setFinanceError] = useState('')
  const [studentFinance, setStudentFinance] =
    useState<StudentFinanceData | null>(null)
  const [studentFinanceLoading, setStudentFinanceLoading] = useState(false)
  const [attendanceHub, setAttendanceHub] =
    useState<AttendanceHubData>(emptyAttendanceHub)
  const [attendanceError, setAttendanceError] = useState('')
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [activeCall, setActiveCall] = useState<AttendanceCallData | null>(null)
  const [graduationHistory, setGraduationHistory] = useState<
    GraduationHistoryEntry[]
  >([])
  const [graduationError, setGraduationError] = useState('')
  const [graduationFocusStudentId, setGraduationFocusStudentId] = useState<
    string | null
  >(null)
  const [studentPortal, setStudentPortal] = useState<StudentPortalData | null>(
    null,
  )

  const selectedStudent =
    selectedStudentId === null
      ? null
      : (students.find((student) => student.id === selectedStudentId) ?? null)

  const displayName = getDisplayName(user)
  const activeStudentsCount = students.filter(
    (student) => student.status === 'Ativo',
  ).length
  const financeSummary = getFinanceSummary(financeDashboard)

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
          setTeachers([])
          setTeachersError('')
          setFinanceDashboard(emptyFinanceDashboard)
          setFinanceError('')
          setStudentFinance(null)
          setAttendanceHub(emptyAttendanceHub)
          setAttendanceError('')
          setActiveCall(null)
          setGraduationHistory([])
          setGraduationError('')
          setGraduationFocusStudentId(null)
          setStudentPortal(null)
        }
      },
    )

    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!authReady || !user || !pendingInvite || pendingUsernameInvite) return

    let cancelled = false
    void acceptStudentInvitation(pendingInvite)
      .then(() => {
        if (cancelled) return
        clearPendingInvitation()
        setPendingInvite(null)
        setInviteClaimError('')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setInviteClaimError(
          error instanceof Error
            ? error.message
            : 'Não foi possível ativar o convite.',
        )
      })

    return () => {
      cancelled = true
    }
  }, [authReady, user, pendingInvite, pendingUsernameInvite])

  useEffect(() => {
    if (!authReady || !user || pendingInvite || pendingUsernameInvite) return

    const currentUser = user
    let cancelled = false

    async function loadAuthenticatedData() {
      setDataLoading(true)
      setDataError('')

      try {
        const session = await loadAcademySession(currentUser.id)
        const nextCatalogs = await loadAcademyCatalogs(session.academyId)

        if (session.role === 'aluno') {
          const portal = await loadStudentPortal(
            session.academyId,
            currentUser.id,
          )

          if (cancelled) return

          setAcademySession(session)
          setCatalogs(nextCatalogs)
          setStudentPortal(portal)
          setStudents([portal.student])
          setFinanceDashboard(emptyFinanceDashboard)
          setFinanceError('')
          setAttendanceHub(emptyAttendanceHub)
          setAttendanceError('')
          setGraduationHistory(portal.graduationHistory)
          setGraduationError('')
          return
        }

        const rawStudents = await loadStudents(session.academyId)
        let nextFinance = emptyFinanceDashboard
        let nextFinanceError = ''
        let nextAttendance = emptyAttendanceHub
        let nextAttendanceError = ''
        let attendanceSummaries: StudentAttendanceSummary[] = []
        let nextGraduationHistory: GraduationHistoryEntry[] = []
        let nextGraduationError = ''

        await Promise.all([
          (session.role === 'professor'
            ? Promise.resolve(emptyFinanceDashboard)
            : loadFinanceDashboard(session.academyId)
          )
            .then((data) => {
              nextFinance = data
            })
            .catch((financeLoadError: unknown) => {
              nextFinanceError =
                financeLoadError instanceof Error
                  ? financeLoadError.message
                  : 'Não foi possível carregar o financeiro.'
            }),
          loadAttendanceHub(session.academyId, currentUser.id, session.role)
            .then((data) => {
              nextAttendance = data
            })
            .catch((attendanceLoadError: unknown) => {
              nextAttendanceError =
                attendanceLoadError instanceof Error
                  ? attendanceLoadError.message
                  : 'Não foi possível carregar as aulas de hoje.'
            }),
          loadStudentAttendanceSummaries(session.academyId)
            .then((data) => {
              attendanceSummaries = data
            })
            .catch(() => {
              attendanceSummaries = []
            }),
          loadGraduationHistory(session.academyId)
            .then((data) => {
              nextGraduationHistory = data
            })
            .catch((graduationLoadError: unknown) => {
              nextGraduationError =
                graduationLoadError instanceof Error
                  ? graduationLoadError.message
                  : 'Não foi possível carregar o histórico de graduação.'
            }),
        ])

        if (cancelled) return

        setAcademySession(session)
        setCatalogs(nextCatalogs)
        setStudentPortal(null)
        setFinanceDashboard(nextFinance)
        setFinanceError(nextFinanceError)
        setAttendanceHub(nextAttendance)
        setAttendanceError(nextAttendanceError)
        setGraduationHistory(nextGraduationHistory)
        setGraduationError(nextGraduationError)
        setStudents(
          applyGraduationToStudents(
            applyAttendanceToStudents(
              applyFinanceToStudents(rawStudents, nextFinance),
              attendanceSummaries,
            ),
            nextGraduationHistory,
          ),
        )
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
  }, [authReady, user, pendingInvite, pendingUsernameInvite])

  useEffect(() => {
    if (!academySession || !selectedStudentId) return

    let cancelled = false

    void loadStudentFinance(academySession.academyId, selectedStudentId)
      .then((data) => {
        if (!cancelled) setStudentFinance(data)
      })
      .catch(() => {
        if (!cancelled) setStudentFinance(null)
      })
      .finally(() => {
        if (!cancelled) setStudentFinanceLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [academySession, selectedStudentId])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [activeSection])

  useEffect(() => {
    if (
      activeSection !== 'teachers' ||
      !academySession ||
      (academySession.role !== 'proprietario' &&
        academySession.role !== 'administrador')
    )
      return

    let cancelled = false
    void loadTeachers(academySession.academyId)
      .then((data) => {
        if (!cancelled) setTeachers(data)
      })
      .catch((error: unknown) => {
        if (!cancelled)
          setTeachersError(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar professores.',
          )
      })
    return () => {
      cancelled = true
    }
  }, [activeSection, academySession])

  async function handleSaveTeacher(input: TeacherInput, existing?: Teacher) {
    if (
      !academySession ||
      !['proprietario', 'administrador'].includes(academySession.role)
    ) {
      throw new Error('Sem permissão para alterar professores.')
    }
    setTeachersLoading(true)
    setTeachersError('')
    try {
      await saveTeacher(academySession.academyId, input, existing)
      setTeachers(await loadTeachers(academySession.academyId))
      await refreshAttendance().catch(() => undefined)
    } finally {
      setTeachersLoading(false)
    }
  }

  async function handleTeacherFirstPassword(password: string) {
    if (!supabase) throw new Error('Login indisponível.')
    const { error } = await supabase.auth.updateUser({ password })
    if (error)
      throw new Error('Não foi possível definir a senha. Tente novamente.')
    const url = new URL(window.location.href)
    url.searchParams.delete('teacher_access')
    window.history.replaceState(null, '', url.toString())
    setTeacherFirstAccess(false)
  }

  async function handleInviteTeacher(teacher: Teacher) {
    if (
      !academySession ||
      !['proprietario', 'administrador'].includes(academySession.role)
    ) {
      throw new Error('Sem permissão para enviar convite.')
    }
    await inviteTeacherByEmail(academySession.academyId, teacher.id)
    setTeachers(await loadTeachers(academySession.academyId))
  }

  async function handleLogin(identifier: string, password: string) {
    if (!supabase) {
      setAuthError('Configure o Supabase antes de entrar.')
      return
    }

    setAuthLoading(true)
    setAuthError('')

    const email = identifier.includes('@')
      ? identifier.trim().toLowerCase()
      : usernameToEmail(identifier)
    if (!email) {
      setAuthError('Informe um nome de usuário válido ou um e-mail.')
      setAuthLoading(false)
      return
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setAuthError('Usuário/e-mail ou senha inválidos, ou acesso indisponível.')
    }

    setAuthLoading(false)
  }

  async function handleUsernameActivation(password: string, username?: string) {
    if (!pendingUsernameInvite) throw new Error('Convite não disponível.')
    return activateUsernameInvitation(pendingUsernameInvite, password, username)
  }

  function handleFinishUsernameInvite() {
    clearUsernameInvitation()
    setPendingUsernameInvite(null)
  }

  async function handleSwitchUsernameAccount() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error('Não foi possível sair da conta atual.')
  }

  async function handleInviteSignup(email: string, password: string) {
    if (!supabase || !pendingInvite) throw new Error('Convite indisponível.')

    const redirectUrl = new URL(window.location.origin + '/')
    redirectUrl.searchParams.set('convite', pendingInvite)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectUrl.toString() },
    })
    if (error) throw new Error(error.message)
    return Boolean(data.session)
  }

  async function handleInviteLogin(email: string, password: string) {
    if (!supabase) throw new Error('Supabase não configurado.')
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error)
      throw new Error(
        'E-mail ou senha inválidos, ou e-mail ainda não confirmado.',
      )
    return true
  }

  function handleDiscardInvite() {
    clearPendingInvitation()
    setPendingInvite(null)
    setInviteClaimError('')
  }

  async function handleSwitchInviteAccount() {
    if (!supabase) return
    await supabase.auth.signOut()
    setInviteClaimError('')
  }

  function handleRetryInvite() {
    if (!pendingInvite) return
    setInviteClaimError('')
    void acceptStudentInvitation(pendingInvite)
      .then(() => {
        clearPendingInvitation()
        setPendingInvite(null)
      })
      .catch((error: unknown) => {
        setInviteClaimError(
          error instanceof Error
            ? error.message
            : 'Não foi possível ativar o convite.',
        )
      })
  }

  async function handleLogout() {
    if (!supabase) return

    await supabase.auth.signOut()
    setMenuOpen(false)
    setActiveSection('dashboard')
    setSelectedStudentId(null)
    setStudentsNotice('')
    setGraduationFocusStudentId(null)
  }

  async function refreshFinance(academyId: string) {
    try {
      const nextFinance = await loadFinanceDashboard(academyId)
      setFinanceDashboard(nextFinance)
      setFinanceError('')
      setStudents((currentStudents) =>
        applyFinanceToStudents(currentStudents, nextFinance),
      )
      return nextFinance
    } catch (error) {
      setFinanceError(
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar o financeiro.',
      )
      throw error
    }
  }

  async function refreshAttendance() {
    if (!academySession || !user) return emptyAttendanceHub

    setAttendanceLoading(true)

    try {
      const nextAttendance = await loadAttendanceHub(
        academySession.academyId,
        user.id,
        academySession.role,
      )
      setAttendanceHub(nextAttendance)
      setAttendanceError('')
      return nextAttendance
    } catch (error) {
      setAttendanceError(
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar as aulas.',
      )
      throw error
    } finally {
      setAttendanceLoading(false)
    }
  }

  async function handleStartAttendanceCall(academyClass: TodayAttendanceClass) {
    if (!academySession) throw new Error('Academia não carregada.')

    setAttendanceLoading(true)
    setAttendanceError('')

    try {
      const call = academyClass.call
        ? await loadAttendanceCall(
            academySession.academyId,
            academyClass.call.id,
          )
        : await startOrResumeAttendanceCall(
            academySession.academyId,
            academyClass.id,
            academyClass.todaySchedule.id,
            attendanceHub.date,
            academyClass.todaySchedule.startTime,
          )

      setActiveCall(call)
      setActiveSection('attendance')
    } catch (error) {
      setAttendanceError(
        error instanceof Error
          ? error.message
          : 'Não foi possível abrir a chamada.',
      )
    } finally {
      setAttendanceLoading(false)
    }
  }

  async function handleTogglePresence(studentId: string, present: boolean) {
    if (!academySession || !activeCall) {
      throw new Error('Chamada não carregada.')
    }

    await setStudentPresence(
      academySession.academyId,
      activeCall.id,
      studentId,
      present,
    )
    setActiveCall(
      await loadAttendanceCall(academySession.academyId, activeCall.id),
    )
  }

  async function handleMarkAllPresent(studentIds: string[]) {
    if (!academySession || !activeCall) {
      throw new Error('Chamada não carregada.')
    }

    await markAllStudentsPresent(
      academySession.academyId,
      activeCall.id,
      studentIds,
    )
    setActiveCall(
      await loadAttendanceCall(academySession.academyId, activeCall.id),
    )
  }

  async function handleFinalizeAttendanceCall() {
    if (!academySession || !activeCall) {
      throw new Error('Chamada não carregada.')
    }

    await finalizeAttendanceCall(activeCall.id)
    const refreshedCall = await loadAttendanceCall(
      academySession.academyId,
      activeCall.id,
    )
    setActiveCall(refreshedCall)
    await refreshAttendance()

    const summaries = await loadStudentAttendanceSummaries(
      academySession.academyId,
    )
    setStudents((currentStudents) =>
      applyAttendanceToStudents(currentStudents, summaries),
    )
  }

  function handleCloseAttendanceCall() {
    setActiveCall(null)
  }

  async function handleRegisterGraduationEvolution(
    input: GraduationUpdateInput,
  ) {
    if (!academySession) throw new Error('Academia não carregada.')

    setGraduationError('')

    try {
      const result = await registerGraduationEvolution(input)
      const nextHistory = await loadGraduationHistory(academySession.academyId)

      setGraduationHistory(nextHistory)
      setStudents((currentStudents) =>
        applyGraduationToStudents(
          currentStudents.map((student) =>
            student.id === result.studentId
              ? {
                  ...student,
                  graduationId: result.graduationId,
                  grade: result.grade,
                }
              : student,
          ),
          nextHistory,
        ),
      )
      setGraduationFocusStudentId(null)
    } catch (error) {
      setGraduationError(
        error instanceof Error
          ? error.message
          : 'Não foi possível registrar a evolução.',
      )
      throw error
    }
  }

  function handleOpenGraduation(studentId?: string) {
    setGraduationFocusStudentId(studentId ?? null)
    setActiveSection('graduation')
  }

  async function handleRegisterPayment(
    charge: FinanceCharge,
    amount: number,
    method: PaymentMethod,
  ) {
    if (!academySession) throw new Error('Academia não carregada.')

    await registerPayment(academySession.academyId, charge.id, amount, method)
    await refreshFinance(academySession.academyId)

    if (selectedStudentId === charge.studentId) {
      setStudentFinance(
        await loadStudentFinance(academySession.academyId, charge.studentId),
      )
    }
  }

  function handleOpenStudent(student: Student) {
    setGraduationFocusStudentId(null)
    setStudentsNotice('')
    setStudentFinance(null)
    setStudentFinanceLoading(true)
    setSelectedStudentId(student.id)
    setActiveSection('student-detail')
  }

  function handleOpenCreateStudent() {
    setGraduationFocusStudentId(null)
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

    const currentStudent = students.find(
      (student) => student.id === savedStudent.id,
    )
    const enrichedStudent = currentStudent
      ? {
          ...savedStudent,
          finance: currentStudent.finance,
          attendance: currentStudent.attendance,
          history: currentStudent.history,
        }
      : savedStudent

    setStudents((currentStudents) =>
      currentStudents.map((student) =>
        student.id === enrichedStudent.id ? enrichedStudent : student,
      ),
    )

    await refreshAttendance().catch(() => undefined)

    return enrichedStudent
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
    await refreshFinance(academySession.academyId)
    await refreshAttendance().catch(() => undefined)
    setSelectedStudentId(null)
    setStudentsNotice(`${newStudent.name} foi cadastrado no Tring.`)
    setActiveSection('students')
  }

  function handleBackToStudents() {
    setGraduationFocusStudentId(null)
    setStudentFinance(null)
    setStudentFinanceLoading(false)
    setActiveSection('students')
  }

  if (!authReady) {
    return <div className="app-state-screen">Carregando Tring...</div>
  }

  if (!supabaseConfigured) {
    return <LoginPage configurationMissing onLogin={async () => undefined} />
  }

  if (pendingUsernameInvite) {
    return (
      <UsernameActivationPage
        invitation={pendingUsernameInvite}
        userIsLoggedIn={Boolean(user)}
        onSubmit={handleUsernameActivation}
        onDiscard={handleFinishUsernameInvite}
        onFinished={handleFinishUsernameInvite}
        onSwitchAccount={handleSwitchUsernameAccount}
      />
    )
  }

  if (pendingInvite) {
    return (
      <InviteAcceptancePage
        claimError={inviteClaimError}
        claiming={Boolean(user)}
        onCreateAccount={handleInviteSignup}
        onDiscard={handleDiscardInvite}
        onLogin={handleInviteLogin}
        onRetry={handleRetryInvite}
        onSwitchAccount={handleSwitchInviteAccount}
        user={user}
      />
    )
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

  if (academySession.role === 'professor' && teacherFirstAccess) {
    return <TeacherFirstAccessPage onSave={handleTeacherFirstPassword} />
  }

  if (academySession.role === 'aluno') {
    if (!studentPortal) {
      return (
        <div className="app-state-screen app-state-screen--error">
          <strong>Seu perfil de aluno não foi encontrado</strong>
          <span>
            Peça para a academia vincular este acesso ao seu cadastro de aluno.
          </span>
          <Button onClick={handleLogout} variant="secondary">
            Sair
          </Button>
        </div>
      )
    }

    return (
      <StudentPortalPage
        academyName={academySession.academyName}
        catalogs={catalogs}
        data={studentPortal}
        onLogout={handleLogout}
      />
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
                {group.items
                  .filter((item) =>
                    academySession.role === 'professor'
                      ? [
                          'dashboard',
                          'classes',
                          'attendance',
                          'graduation',
                        ].includes(item.section ?? '')
                      : true,
                  )
                  .map((item) => {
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
                            if (item.section !== 'graduation') {
                              setGraduationFocusStudentId(null)
                            }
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

          {(activeSection === 'dashboard' || activeSection === 'students') &&
            (academySession.role === 'proprietario' ||
              academySession.role === 'administrador') && (
              <Button
                className="app-header__new-student"
                onClick={handleOpenCreateStudent}
              >
                <Plus aria-hidden="true" size={18} />
                Novo aluno
              </Button>
            )}
        </header>

        {activeSection === 'graduation' ? (
          <GraduationPage
            catalogs={catalogs}
            error={graduationError}
            history={graduationHistory}
            initialStudentId={graduationFocusStudentId}
            onRegisterEvolution={handleRegisterGraduationEvolution}
            students={
              academySession.role === 'professor'
                ? students.filter((student) =>
                    attendanceHub.classes.some(
                      (academyClass) => academyClass.id === student.classId,
                    ),
                  )
                : students
            }
          />
        ) : activeSection === 'teachers' &&
          (academySession.role === 'proprietario' ||
            academySession.role === 'administrador') ? (
          <TeachersPage
            catalogs={catalogs}
            teachers={teachers}
            loading={teachersLoading}
            error={teachersError}
            onSave={handleSaveTeacher}
            onInvite={handleInviteTeacher}
          />
        ) : activeSection === 'finance' &&
          academySession.role !== 'professor' ? (
          <FinancePage
            data={financeDashboard}
            error={financeError}
            onRegisterPayment={handleRegisterPayment}
            students={students}
          />
        ) : activeSection === 'classes' || activeSection === 'attendance' ? (
          <AttendancePage
            activeCall={activeCall}
            catalogs={catalogs}
            data={attendanceHub}
            error={attendanceError}
            loading={attendanceLoading}
            mode={activeSection === 'classes' ? 'classes' : 'today'}
            onCloseCall={handleCloseAttendanceCall}
            onFinalizeCall={handleFinalizeAttendanceCall}
            onMarkAllPresent={handleMarkAllPresent}
            onStartCall={handleStartAttendanceCall}
            onTogglePresence={handleTogglePresence}
            students={students}
          />
        ) : activeSection === 'students' &&
          academySession.role !== 'professor' ? (
          <StudentsPage
            catalogs={catalogs}
            notice={studentsNotice}
            onCreateStudent={handleOpenCreateStudent}
            onOpenStudent={handleOpenStudent}
            students={students}
          />
        ) : activeSection === 'student-create' &&
          academySession.role !== 'professor' ? (
          <StudentCreatePage
            catalogs={catalogs}
            onCancel={handleBackToStudents}
            onCreateStudent={handleCreateStudent}
          />
        ) : activeSection === 'student-detail' &&
          selectedStudent &&
          academySession.role !== 'professor' ? (
          <StudentDetailPage
            canInviteStudent={
              academySession.role === 'proprietario' ||
              academySession.role === 'administrador'
            }
            catalogs={catalogs}
            financeData={studentFinance ?? undefined}
            financeLoading={studentFinanceLoading}
            graduationHistory={graduationHistory.filter(
              (entry) => entry.studentId === selectedStudent.id,
            )}
            onBack={handleBackToStudents}
            onOpenGraduation={handleOpenGraduation}
            onUpdateStudent={handleUpdateStudent}
            student={selectedStudent}
          />
        ) : academySession.role === 'professor' ? (
          <ProfessorDashboard
            data={attendanceHub}
            displayName={displayName}
            onOpenAttendance={() => setActiveSection('attendance')}
            onOpenClasses={() => setActiveSection('classes')}
            onStartCall={handleStartAttendanceCall}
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
                  <span>
                    A receber em {financeDashboard.monthLabel || 'este mês'}
                  </span>

                  <CircleDollarSign
                    aria-hidden="true"
                    size={24}
                    strokeWidth={1.8}
                  />
                </div>

                <strong className="receivable-card__value">
                  {formatCurrency(financeSummary.open)}
                </strong>

                <div className="receivable-card__bottom">
                  <span>
                    {financeSummary.pendingCount} mensalidades pendentes
                  </span>

                  <button
                    onClick={() => setActiveSection('finance')}
                    type="button"
                  >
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
                  <strong>{financeSummary.overdueStudents} alunos</strong>
                  <p>
                    {formatCurrency(financeSummary.overdueAmount)} pendentes
                  </p>
                </div>

                <button
                  aria-label="Ver alunos em atraso"
                  onClick={() => setActiveSection('finance')}
                  type="button"
                >
                  <ArrowRight size={18} />
                </button>
              </Card>
            </section>

            <section className="month-summary">
              <div>
                <span>Recebido no mês</span>
                <strong>{formatCurrency(financeSummary.received)}</strong>
              </div>

              <div>
                <span>Alunos ativos</span>
                <strong>{activeStudentsCount}</strong>
              </div>

              <div>
                <span>Recebido</span>
                <strong>{financeSummary.receivedPercent}%</strong>
              </div>

              <div className="month-summary__progress">
                <div>
                  <span>
                    Previsto em {financeDashboard.monthLabel || 'este mês'}
                  </span>
                  <strong>{formatCurrency(financeSummary.expected)}</strong>
                </div>

                <div className="progress">
                  <div
                    className="progress__bar"
                    style={{ width: `${financeSummary.receivedPercent}%` }}
                  />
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
                    <div className="attention-item">
                      <div className="attention-item__indicator attention-item__indicator--danger" />
                      <div className="attention-item__content">
                        <strong>
                          {financeSummary.overdueStudents} alunos estão em
                          atraso
                        </strong>
                        <span>
                          {formatCurrency(financeSummary.overdueAmount)} em
                          saldo vencido
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveSection('finance')}
                        type="button"
                      >
                        Ver financeiro
                        <ArrowRight aria-hidden="true" size={14} />
                      </button>
                    </div>

                    <div className="attention-item">
                      <div className="attention-item__indicator attention-item__indicator--warning" />
                      <div className="attention-item__content">
                        <strong>
                          {financeSummary.dueTodayCount} mensalidades vencem
                          hoje
                        </strong>
                        <span>Acompanhe os recebimentos do dia</span>
                      </div>
                      <button
                        onClick={() => setActiveSection('finance')}
                        type="button"
                      >
                        Ver cobranças
                        <ArrowRight aria-hidden="true" size={14} />
                      </button>
                    </div>

                    <div className="attention-item">
                      <div className="attention-item__indicator attention-item__indicator--neutral" />
                      <div className="attention-item__content">
                        <strong>{activeStudentsCount} alunos ativos</strong>
                        <span>Base atual da academia</span>
                      </div>
                      <button
                        onClick={() => setActiveSection('students')}
                        type="button"
                      >
                        Ver alunos
                        <ArrowRight aria-hidden="true" size={14} />
                      </button>
                    </div>
                  </div>
                </Card>

                <Card className="payments-card">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Financeiro</span>
                      <h2>Recebimentos recentes</h2>
                    </div>

                    <button
                      className="text-action"
                      onClick={() => setActiveSection('finance')}
                      type="button"
                    >
                      Ver todos
                      <ArrowRight aria-hidden="true" size={15} />
                    </button>
                  </div>

                  <div className="payment-list">
                    {financeDashboard.recentPayments.length > 0 ? (
                      financeDashboard.recentPayments
                        .slice(0, 3)
                        .map((payment) => {
                          const studentName =
                            students.find(
                              (student) => student.id === payment.studentId,
                            )?.name ?? 'Aluno'

                          return (
                            <div className="payment-item" key={payment.id}>
                              <div className="payment-item__status">
                                <CheckCircle2
                                  aria-hidden="true"
                                  size={19}
                                  strokeWidth={2}
                                />
                              </div>
                              <div className="payment-item__person">
                                <strong>{studentName}</strong>
                                <span>
                                  {getPaymentMethodLabel(payment.method)} •{' '}
                                  {formatPaymentDateTime(payment.paidAt)}
                                </span>
                              </div>
                              <strong className="payment-item__value">
                                {formatCurrency(payment.amount)}
                              </strong>
                              <span className="payment-item__badge">Pago</span>
                            </div>
                          )
                        })
                    ) : (
                      <div className="dashboard-empty-state">
                        Nenhum pagamento registrado ainda.
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              <aside className="dashboard-side">
                <Card className="today-card">
                  <div className="section-header">
                    <div>
                      <span className="section-kicker">Agenda</span>
                      <h2>Aulas de hoje</h2>
                    </div>

                    <CalendarDays
                      aria-hidden="true"
                      className="today-card__calendar"
                      size={21}
                    />
                  </div>

                  <div className="today-list">
                    {attendanceHub.todayClasses.length > 0 ? (
                      attendanceHub.todayClasses
                        .slice(0, 3)
                        .map((academyClass) => (
                          <div
                            className="today-item"
                            key={academyClass.todaySchedule.id}
                          >
                            <span className="today-item__time">
                              {academyClass.todaySchedule.startTime.slice(0, 5)}
                            </span>
                            <div>
                              <strong>{academyClass.name}</strong>
                              <span>{academyClass.studentCount} alunos</span>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="dashboard-empty-state">
                        Nenhuma aula programada para hoje.
                      </div>
                    )}
                  </div>

                  <button
                    className="today-card__action"
                    onClick={() => setActiveSection('attendance')}
                    type="button"
                  >
                    <ClipboardCheck aria-hidden="true" size={17} />
                    Abrir chamada
                  </button>
                </Card>

                <Card className="quick-payment">
                  <div>
                    <CircleDollarSign aria-hidden="true" size={22} />
                  </div>

                  <strong>Recebeu uma mensalidade?</strong>
                  <span>Registre o pagamento em poucos segundos.</span>

                  <Button onClick={() => setActiveSection('finance')}>
                    Registrar pagamento
                  </Button>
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

        {academySession.role === 'professor' ? (
          <button
            className={`mobile-nav__item ${activeSection === 'classes' ? 'mobile-nav__item--active' : ''}`}
            onClick={() => setActiveSection('classes')}
            type="button"
          >
            <CalendarDays aria-hidden="true" size={20} />
            <span>Turmas</span>
          </button>
        ) : (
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
        )}

        {academySession.role === 'professor' ? (
          <button
            className={`mobile-nav__item ${
              activeSection === 'attendance' || activeSection === 'classes'
                ? 'mobile-nav__item--active'
                : ''
            }`}
            onClick={() => setActiveSection('attendance')}
            type="button"
          >
            <ClipboardCheck aria-hidden="true" size={20} />
            <span>Chamada</span>
          </button>
        ) : (
          <button
            className={`mobile-nav__item ${
              activeSection === 'finance' ? 'mobile-nav__item--active' : ''
            }`}
            onClick={() => setActiveSection('finance')}
            type="button"
          >
            <WalletCards aria-hidden="true" size={20} />
            <span>Financeiro</span>
          </button>
        )}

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
