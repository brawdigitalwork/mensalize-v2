import { requireSupabase } from '../../lib/supabase'
import type { GraduationHistoryEntry } from '../graduation/graduationData'
import type {
  FinanceCharge,
  FinancePayment,
  PaymentMethod,
  StudentFinanceData,
} from '../finance/financeData'
import {
  createEmptyStudentHistory,
  formatStudentPhone,
  getStudentInitials,
  type Student,
} from '../students/studentsData'
import type {
  StudentPortalAttendanceRecord,
  StudentPortalData,
  StudentPortalProfessor,
  StudentPortalSchedule,
} from './studentPortalData'

type StudentRow = {
  id: string
  nome: string
  whatsapp: string | null
  situacao: 'ativo' | 'inativo'
  modalidade_id: string
  turma_id: string | null
  graduacao_id: string | null
  mensalidade_valor: number | string
  dia_vencimento: number
  grau: number
  created_at: string
}

type ClassRow = { id: string; nome: string }
type ScheduleRow = {
  id: string
  dia_semana: number
  horario_inicio: string
  horario_fim: string | null
}
type ClassProfessorRow = { professor_id: string }
type ProfessorRow = { id: string; nome: string }
type ChargeRow = {
  id: string
  aluno_id: string
  competencia: string
  valor: number | string
  vencimento: string
  valor_pago: number | string
  saldo: number | string
  status: FinanceCharge['status']
  ultimo_pagamento_em: string | null
}
type PaymentRow = {
  id: string
  aluno_id: string
  mensalidade_id: string
  valor: number | string
  forma_pagamento: PaymentMethod
  pago_em: string
  observacao: string | null
}
type GraduationRow = {
  id: string
  aluno_id: string
  graduacao_anterior_id: string | null
  grau_anterior: number
  graduacao_id: string
  grau: number
  data_evento: string
  observacao: string | null
  created_at: string
}
type CallRow = {
  id: string
  data: string
  horario_inicio: string
}
type PresenceRow = {
  chamada_id: string
  status: 'presente' | 'falta'
}

function mapStudent(row: StudentRow): Student {
  return {
    id: row.id,
    name: row.nome,
    initials: getStudentInitials(row.nome),
    phone: row.whatsapp ? formatStudentPhone(row.whatsapp) : 'Não informado',
    classId: row.turma_id,
    graduationId: row.graduacao_id,
    modalityId: row.modalidade_id,
    grade: Number(row.grau ?? 0),
    finance: 'Sem histórico',
    status: row.situacao === 'inativo' ? 'Inativo' : 'Ativo',
    attendance: '—',
    monthlyFee: Number(row.mensalidade_valor ?? 0),
    dueDay: row.dia_vencimento,
    createdAt: row.created_at,
    history: createEmptyStudentHistory(),
  }
}

function mapCharge(row: ChargeRow): FinanceCharge {
  return {
    id: row.id,
    studentId: row.aluno_id,
    competence: row.competencia,
    amount: Number(row.valor),
    dueDate: row.vencimento,
    paidAmount: Number(row.valor_pago),
    balance: Number(row.saldo),
    status: row.status,
    lastPaymentAt: row.ultimo_pagamento_em,
  }
}

function mapPayment(row: PaymentRow): FinancePayment {
  return {
    id: row.id,
    studentId: row.aluno_id,
    chargeId: row.mensalidade_id,
    amount: Number(row.valor),
    method: row.forma_pagamento,
    paidAt: row.pago_em,
    note: row.observacao,
  }
}

function mapGraduation(row: GraduationRow): GraduationHistoryEntry {
  return {
    id: row.id,
    studentId: row.aluno_id,
    previousGraduationId: row.graduacao_anterior_id,
    previousGrade: Number(row.grau_anterior),
    graduationId: row.graduacao_id,
    grade: Number(row.grau),
    eventDate: row.data_evento,
    note: row.observacao,
    createdAt: row.created_at,
  }
}

async function loadOwnFinance(
  academyId: string,
  studentId: string,
): Promise<StudentFinanceData> {
  const supabase = requireSupabase()
  const [chargesResult, paymentsResult] = await Promise.all([
    supabase
      .from('mensalidades_status')
      .select(
        'id,aluno_id,competencia,valor,vencimento,valor_pago,saldo,status,ultimo_pagamento_em',
      )
      .eq('academia_id', academyId)
      .eq('aluno_id', studentId)
      .order('competencia', { ascending: false })
      .limit(12),
    supabase
      .from('pagamentos')
      .select(
        'id,aluno_id,mensalidade_id,valor,forma_pagamento,pago_em,observacao',
      )
      .eq('academia_id', academyId)
      .eq('aluno_id', studentId)
      .order('pago_em', { ascending: false })
      .limit(12),
  ])

  if (chargesResult.error) throw chargesResult.error
  if (paymentsResult.error) throw paymentsResult.error

  return {
    charges: ((chargesResult.data ?? []) as ChargeRow[]).map(mapCharge),
    payments: ((paymentsResult.data ?? []) as PaymentRow[]).map(mapPayment),
  }
}

async function loadOwnGraduationHistory(
  academyId: string,
  studentId: string,
): Promise<GraduationHistoryEntry[]> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('graduacao_historico')
    .select(
      'id,aluno_id,graduacao_anterior_id,grau_anterior,graduacao_id,grau,data_evento,observacao,created_at',
    )
    .eq('academia_id', academyId)
    .eq('aluno_id', studentId)
    .order('data_evento', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) throw error
  return ((data ?? []) as GraduationRow[]).map(mapGraduation)
}

async function loadOwnAttendance(
  academyId: string,
  studentId: string,
  classId: string | null,
) {
  if (!classId) {
    return { presentCount: 0, totalCount: 0, percentage: 0, recent: [] }
  }

  const supabase = requireSupabase()
  const fromDate = new Date()
  fromDate.setDate(fromDate.getDate() - 29)
  const fromDateKey = `${fromDate.getFullYear()}-${String(
    fromDate.getMonth() + 1,
  ).padStart(2, '0')}-${String(fromDate.getDate()).padStart(2, '0')}`

  const { data: callsData, error: callsError } = await supabase
    .from('chamadas')
    .select('id,data,horario_inicio')
    .eq('academia_id', academyId)
    .eq('turma_id', classId)
    .eq('status', 'finalizada')
    .gte('data', fromDateKey)
    .order('data', { ascending: false })
    .order('horario_inicio', { ascending: false })
    .limit(30)

  if (callsError) throw callsError
  const calls = (callsData ?? []) as CallRow[]
  if (calls.length === 0) {
    return { presentCount: 0, totalCount: 0, percentage: 0, recent: [] }
  }

  const callIds = calls.map((call) => call.id)
  const { data: presenceData, error: presenceError } = await supabase
    .from('presencas')
    .select('chamada_id,status')
    .eq('academia_id', academyId)
    .eq('aluno_id', studentId)
    .in('chamada_id', callIds)

  if (presenceError) throw presenceError

  const presences = (presenceData ?? []) as PresenceRow[]
  const presenceByCall = new Map(
    presences.map((presence) => [presence.chamada_id, presence.status]),
  )

  const recent: StudentPortalAttendanceRecord[] = calls
    .filter((call) => presenceByCall.has(call.id))
    .map((call) => ({
      id: `${call.id}-${studentId}`,
      callId: call.id,
      date: call.data,
      time: call.horario_inicio,
      status: presenceByCall.get(call.id) ?? 'falta',
    }))

  const presentCount = recent.filter(
    (item) => item.status === 'presente',
  ).length
  const totalCount = recent.length

  return {
    presentCount,
    totalCount,
    percentage:
      totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0,
    recent: recent.slice(0, 6),
  }
}

export async function loadStudentPortal(
  academyId: string,
  userId: string,
): Promise<StudentPortalData> {
  const supabase = requireSupabase()
  const { data: studentData, error: studentError } = await supabase
    .from('alunos')
    .select(
      'id,nome,whatsapp,situacao,modalidade_id,turma_id,graduacao_id,mensalidade_valor,dia_vencimento,grau,created_at',
    )
    .eq('academia_id', academyId)
    .eq('auth_user_id', userId)
    .maybeSingle()

  if (studentError) throw studentError
  if (!studentData) {
    throw new Error(
      'Seu acesso existe, mas ainda não está vinculado ao seu cadastro de aluno.',
    )
  }

  const student = mapStudent(studentData as StudentRow)

  const [finance, graduationHistory, attendance] = await Promise.all([
    loadOwnFinance(academyId, student.id),
    loadOwnGraduationHistory(academyId, student.id),
    loadOwnAttendance(academyId, student.id, student.classId),
  ])

  let classInfo: StudentPortalData['classInfo'] = null

  if (student.classId) {
    const [classResult, schedulesResult, linksResult] = await Promise.all([
      supabase
        .from('turmas')
        .select('id,nome')
        .eq('academia_id', academyId)
        .eq('id', student.classId)
        .maybeSingle(),
      supabase
        .from('turma_horarios')
        .select('id,dia_semana,horario_inicio,horario_fim')
        .eq('academia_id', academyId)
        .eq('turma_id', student.classId)
        .eq('ativo', true)
        .order('dia_semana')
        .order('horario_inicio'),
      supabase
        .from('turma_professores')
        .select('professor_id')
        .eq('academia_id', academyId)
        .eq('turma_id', student.classId)
        .eq('ativo', true),
    ])

    if (classResult.error) throw classResult.error
    if (schedulesResult.error) throw schedulesResult.error
    if (linksResult.error) throw linksResult.error

    const professorIds = ((linksResult.data ?? []) as ClassProfessorRow[]).map(
      (link) => link.professor_id,
    )
    let professors: StudentPortalProfessor[] = []

    if (professorIds.length > 0) {
      const { data: professorData, error: professorError } = await supabase
        .from('professores')
        .select('id,nome')
        .eq('academia_id', academyId)
        .in('id', professorIds)
        .eq('ativo', true)
        .order('nome')

      if (professorError) throw professorError
      professors = ((professorData ?? []) as ProfessorRow[]).map(
        (professor) => ({
          id: professor.id,
          name: professor.nome,
        }),
      )
    }

    if (classResult.data) {
      const academyClass = classResult.data as ClassRow
      classInfo = {
        id: academyClass.id,
        name: academyClass.nome,
        schedules: ((schedulesResult.data ?? []) as ScheduleRow[]).map(
          (schedule): StudentPortalSchedule => ({
            id: schedule.id,
            dayOfWeek: schedule.dia_semana,
            startTime: schedule.horario_inicio,
            endTime: schedule.horario_fim,
          }),
        ),
        professors,
      }
    }
  }

  return {
    student,
    classInfo,
    finance,
    attendance,
    graduationHistory,
  }
}
