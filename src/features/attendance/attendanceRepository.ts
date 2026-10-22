import { requireSupabase } from '../../lib/supabase'
import {
  emptyAttendanceHub,
  getAttendanceDateLabel,
  getIsoWeekday,
  getLocalDateKey,
  type AttendanceCallData,
  type AttendanceCallSummary,
  type AttendanceClass,
  type AttendanceHubData,
  type AttendanceProfessor,
  type AttendanceSchedule,
  type TodayAttendanceClass,
  type StudentAttendanceSummary,
} from './attendanceData'

type ClassRow = {
  id: string
  nome: string
  modalidade_id: string
  ativo: boolean
}

type ScheduleRow = {
  id: string
  turma_id: string
  dia_semana: number
  horario_inicio: string
  horario_fim: string | null
  ativo: boolean
}

type ProfessorRow = {
  id: string
  nome: string
  auth_user_id: string | null
  ativo: boolean
}

type ClassProfessorRow = {
  turma_id: string
  professor_id: string
  ativo: boolean
}

type StudentClassRow = {
  id: string
  turma_id: string | null
  situacao: 'ativo' | 'inativo'
}

type CallRow = {
  id: string
  turma_id: string
  turma_horario_id: string | null
  data: string
  horario_inicio: string
  status: 'aberta' | 'finalizada'
}

type PresenceRow = {
  chamada_id: string
  aluno_id: string
  status: 'presente' | 'falta'
}

function mapSchedule(row: ScheduleRow): AttendanceSchedule {
  return {
    id: row.id,
    dayOfWeek: row.dia_semana,
    startTime: row.horario_inicio,
    endTime: row.horario_fim,
  }
}

function buildCallSummary(
  call: CallRow,
  presences: PresenceRow[],
  totalCount: number,
): AttendanceCallSummary {
  const related = presences.filter(
    (presence) => presence.chamada_id === call.id,
  )

  return {
    id: call.id,
    classId: call.turma_id,
    scheduleId: call.turma_horario_id,
    date: call.data,
    startTime: call.horario_inicio,
    status: call.status,
    presentCount: related.filter((presence) => presence.status === 'presente')
      .length,
    absentCount: related.filter((presence) => presence.status === 'falta')
      .length,
    totalCount,
  }
}

export async function loadAttendanceHub(
  academyId: string,
  userId: string,
  role: string,
): Promise<AttendanceHubData> {
  const supabase = requireSupabase()
  const date = new Date()
  const dateKey = getLocalDateKey(date)
  const weekday = getIsoWeekday(date)

  const [
    classesResult,
    schedulesResult,
    professorsResult,
    linksResult,
    studentsResult,
  ] = await Promise.all([
    supabase
      .from('turmas')
      .select('id,nome,modalidade_id,ativo')
      .eq('academia_id', academyId)
      .eq('ativo', true)
      .order('nome'),
    supabase
      .from('turma_horarios')
      .select('id,turma_id,dia_semana,horario_inicio,horario_fim,ativo')
      .eq('academia_id', academyId)
      .eq('ativo', true)
      .order('dia_semana')
      .order('horario_inicio'),
    supabase
      .from('professores')
      .select('id,nome,auth_user_id,ativo')
      .eq('academia_id', academyId)
      .eq('ativo', true)
      .order('nome'),
    supabase
      .from('turma_professores')
      .select('turma_id,professor_id,ativo')
      .eq('academia_id', academyId)
      .eq('ativo', true),
    supabase
      .from('alunos')
      .select('id,turma_id,situacao')
      .eq('academia_id', academyId)
      .eq('situacao', 'ativo'),
  ])

  if (classesResult.error) throw classesResult.error
  if (schedulesResult.error) throw schedulesResult.error
  if (professorsResult.error) throw professorsResult.error
  if (linksResult.error) throw linksResult.error
  if (studentsResult.error) throw studentsResult.error

  const classRows = (classesResult.data ?? []) as ClassRow[]
  const scheduleRows = (schedulesResult.data ?? []) as ScheduleRow[]
  const professorRows = (professorsResult.data ?? []) as ProfessorRow[]
  const linkRows = (linksResult.data ?? []) as ClassProfessorRow[]
  const studentRows = (studentsResult.data ?? []) as StudentClassRow[]

  let allowedClassIds: Set<string> | null = null

  if (role === 'professor') {
    const professor = professorRows.find(
      (item) => item.auth_user_id === userId && item.ativo,
    )

    allowedClassIds = new Set(
      professor
        ? linkRows
            .filter((item) => item.professor_id === professor.id && item.ativo)
            .map((item) => item.turma_id)
        : [],
    )
  }

  const visibleClassRows = allowedClassIds
    ? classRows.filter((item) => allowedClassIds?.has(item.id))
    : classRows

  const professorById = new Map(
    professorRows.map((professor) => [professor.id, professor]),
  )

  const classes: AttendanceClass[] = visibleClassRows.map((academyClass) => {
    const schedules = scheduleRows
      .filter((schedule) => schedule.turma_id === academyClass.id)
      .map(mapSchedule)

    const professors: AttendanceProfessor[] = linkRows
      .filter((link) => link.turma_id === academyClass.id)
      .map((link) => professorById.get(link.professor_id))
      .filter((professor): professor is ProfessorRow => Boolean(professor))
      .map((professor) => ({ id: professor.id, name: professor.nome }))

    return {
      id: academyClass.id,
      name: academyClass.nome,
      modalityId: academyClass.modalidade_id,
      schedules,
      professors,
      studentCount: studentRows.filter(
        (student) => student.turma_id === academyClass.id,
      ).length,
    }
  })

  if (classes.length === 0) {
    return {
      ...emptyAttendanceHub,
      date: dateKey,
      dateLabel: getAttendanceDateLabel(date),
      weekday,
      classes: [],
      todayClasses: [],
    }
  }

  const classIds = classes.map((item) => item.id)
  const callsResult = await supabase
    .from('chamadas')
    .select('id,turma_id,turma_horario_id,data,horario_inicio,status')
    .eq('academia_id', academyId)
    .eq('data', dateKey)
    .in('turma_id', classIds)

  if (callsResult.error) throw callsResult.error

  const calls = (callsResult.data ?? []) as CallRow[]
  let presences: PresenceRow[] = []

  if (calls.length > 0) {
    const presenceResult = await supabase
      .from('presencas')
      .select('chamada_id,aluno_id,status')
      .eq('academia_id', academyId)
      .in(
        'chamada_id',
        calls.map((call) => call.id),
      )

    if (presenceResult.error) throw presenceResult.error
    presences = (presenceResult.data ?? []) as PresenceRow[]
  }

  const todayClasses: TodayAttendanceClass[] = classes
    .flatMap((academyClass) =>
      academyClass.schedules
        .filter((schedule) => schedule.dayOfWeek === weekday)
        .map((todaySchedule) => {
          const call = calls.find(
            (item) =>
              item.turma_id === academyClass.id &&
              item.horario_inicio.slice(0, 5) ===
                todaySchedule.startTime.slice(0, 5),
          )

          return {
            ...academyClass,
            todaySchedule,
            call: call
              ? buildCallSummary(call, presences, academyClass.studentCount)
              : null,
          }
        }),
    )
    .sort((a, b) =>
      a.todaySchedule.startTime.localeCompare(b.todaySchedule.startTime),
    )

  return {
    date: dateKey,
    dateLabel: getAttendanceDateLabel(date),
    weekday,
    classes,
    todayClasses,
  }
}

export async function loadAttendanceCall(
  academyId: string,
  callId: string,
): Promise<AttendanceCallData> {
  const supabase = requireSupabase()

  const { data: callData, error: callError } = await supabase
    .from('chamadas')
    .select('id,turma_id,turma_horario_id,data,horario_inicio,status')
    .eq('academia_id', academyId)
    .eq('id', callId)
    .single()

  if (callError) throw callError
  const call = callData as CallRow

  const [presenceResult, studentsResult] = await Promise.all([
    supabase
      .from('presencas')
      .select('chamada_id,aluno_id,status')
      .eq('academia_id', academyId)
      .eq('chamada_id', callId),
    supabase
      .from('alunos')
      .select('id,turma_id,situacao')
      .eq('academia_id', academyId)
      .eq('turma_id', call.turma_id)
      .eq('situacao', 'ativo'),
  ])

  if (presenceResult.error) throw presenceResult.error
  if (studentsResult.error) throw studentsResult.error

  const presences = (presenceResult.data ?? []) as PresenceRow[]
  const students = (studentsResult.data ?? []) as StudentClassRow[]
  const summary = buildCallSummary(call, presences, students.length)

  return {
    ...summary,
    presentStudentIds: presences
      .filter((presence) => presence.status === 'presente')
      .map((presence) => presence.aluno_id),
    absentStudentIds: presences
      .filter((presence) => presence.status === 'falta')
      .map((presence) => presence.aluno_id),
  }
}

export async function startOrResumeAttendanceCall(
  academyId: string,
  classId: string,
  scheduleId: string,
  date: string,
  startTime: string,
): Promise<AttendanceCallData> {
  const supabase = requireSupabase()
  const normalizedStart = startTime.length === 5 ? `${startTime}:00` : startTime

  const { data: existing, error: existingError } = await supabase
    .from('chamadas')
    .select('id')
    .eq('academia_id', academyId)
    .eq('turma_id', classId)
    .eq('data', date)
    .eq('horario_inicio', normalizedStart)
    .maybeSingle()

  if (existingError) throw existingError

  let callId = existing?.id as string | undefined

  if (!callId) {
    const { data, error } = await supabase
      .from('chamadas')
      .insert({
        academia_id: academyId,
        turma_id: classId,
        turma_horario_id: scheduleId,
        data: date,
        horario_inicio: normalizedStart,
        status: 'aberta',
      })
      .select('id')
      .single()

    if (error) throw error
    callId = data.id as string
  }

  return loadAttendanceCall(academyId, callId)
}

export async function setStudentPresence(
  academyId: string,
  callId: string,
  studentId: string,
  present: boolean,
) {
  const supabase = requireSupabase()

  if (present) {
    const { error } = await supabase.from('presencas').upsert(
      {
        academia_id: academyId,
        chamada_id: callId,
        aluno_id: studentId,
        status: 'presente',
      },
      { onConflict: 'chamada_id,aluno_id' },
    )

    if (error) throw error
    return
  }

  const { error } = await supabase
    .from('presencas')
    .delete()
    .eq('academia_id', academyId)
    .eq('chamada_id', callId)
    .eq('aluno_id', studentId)

  if (error) throw error
}

export async function markAllStudentsPresent(
  academyId: string,
  callId: string,
  studentIds: string[],
) {
  if (studentIds.length === 0) return

  const supabase = requireSupabase()
  const { error } = await supabase.from('presencas').upsert(
    studentIds.map((studentId) => ({
      academia_id: academyId,
      chamada_id: callId,
      aluno_id: studentId,
      status: 'presente',
    })),
    { onConflict: 'chamada_id,aluno_id' },
  )

  if (error) throw error
}

export async function finalizeAttendanceCall(callId: string): Promise<void> {
  const supabase = requireSupabase()
  const { error } = await supabase.rpc('finalizar_chamada', {
    p_chamada_id: callId,
  })

  if (error) throw error
}

export async function loadStudentAttendanceSummaries(
  academyId: string,
): Promise<StudentAttendanceSummary[]> {
  const supabase = requireSupabase()
  const fromDate = new Date()
  fromDate.setDate(fromDate.getDate() - 29)
  const fromDateKey = getLocalDateKey(fromDate)

  const { data: callData, error: callError } = await supabase
    .from('chamadas')
    .select('id,turma_id,turma_horario_id,data,horario_inicio,status')
    .eq('academia_id', academyId)
    .eq('status', 'finalizada')
    .gte('data', fromDateKey)
    .order('data', { ascending: false })
    .order('horario_inicio', { ascending: false })

  if (callError) throw callError

  const calls = (callData ?? []) as CallRow[]
  if (calls.length === 0) return []

  const { data: presenceData, error: presenceError } = await supabase
    .from('presencas')
    .select('chamada_id,aluno_id,status')
    .eq('academia_id', academyId)
    .in(
      'chamada_id',
      calls.map((call) => call.id),
    )

  if (presenceError) throw presenceError

  const presences = (presenceData ?? []) as PresenceRow[]
  const callById = new Map(calls.map((call) => [call.id, call]))
  const summaryMap = new Map<
    string,
    {
      studentId: string
      presentCount: number
      totalCount: number
      lastAttendance: null | {
        dateLabel: string
        time: string
        classId: string
        sortKey: string
      }
    }
  >()

  presences.forEach((presence) => {
    const call = callById.get(presence.chamada_id)
    if (!call) return

    const current = summaryMap.get(presence.aluno_id) ?? {
      studentId: presence.aluno_id,
      presentCount: 0,
      totalCount: 0,
      lastAttendance: null,
    }

    current.totalCount += 1

    if (presence.status === 'presente') {
      current.presentCount += 1
      const sortKey = `${call.data}T${call.horario_inicio}`

      if (!current.lastAttendance || sortKey > current.lastAttendance.sortKey) {
        const dateValue = new Date(`${call.data}T12:00:00`)
        current.lastAttendance = {
          dateLabel: new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
          }).format(dateValue),
          time: call.horario_inicio.slice(0, 5),
          classId: call.turma_id,
          sortKey,
        }
      }
    }

    summaryMap.set(presence.aluno_id, current)
  })

  return Array.from(summaryMap.values()).map((summary) => ({
    studentId: summary.studentId,
    presentCount: summary.presentCount,
    totalCount: summary.totalCount,
    percentage:
      summary.totalCount > 0
        ? Math.round((summary.presentCount / summary.totalCount) * 100)
        : 0,
    lastAttendance: summary.lastAttendance
      ? {
          dateLabel: summary.lastAttendance.dateLabel,
          time: summary.lastAttendance.time,
          classId: summary.lastAttendance.classId,
        }
      : null,
  }))
}
