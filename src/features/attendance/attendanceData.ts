import type { Student } from '../students/studentsData'

export type AttendanceSchedule = {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string | null
}

export type AttendanceProfessor = {
  id: string
  name: string
}

export type AttendanceCallStatus = 'aberta' | 'finalizada'

export type AttendanceCallSummary = {
  id: string
  classId: string
  scheduleId: string | null
  date: string
  startTime: string
  status: AttendanceCallStatus
  presentCount: number
  absentCount: number
  totalCount: number
}

export type AttendanceClass = {
  id: string
  name: string
  modalityId: string
  schedules: AttendanceSchedule[]
  professors: AttendanceProfessor[]
  studentCount: number
}

export type TodayAttendanceClass = AttendanceClass & {
  todaySchedule: AttendanceSchedule
  call: AttendanceCallSummary | null
}

export type AttendanceHubData = {
  date: string
  dateLabel: string
  weekday: number
  classes: AttendanceClass[]
  todayClasses: TodayAttendanceClass[]
}

export type AttendanceCallData = AttendanceCallSummary & {
  presentStudentIds: string[]
  absentStudentIds: string[]
}

export const emptyAttendanceHub: AttendanceHubData = {
  date: '',
  dateLabel: '',
  weekday: 1,
  classes: [],
  todayClasses: [],
}

export const weekdayLabels: Record<number, string> = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
  7: 'Dom',
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getIsoWeekday(date = new Date()) {
  const day = date.getDay()
  return day === 0 ? 7 : day
}

export function getAttendanceDateLabel(date = new Date()) {
  const value = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)

  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatClassTime(time: string) {
  return time.slice(0, 5)
}

export function formatClassSchedule(schedules: AttendanceSchedule[]) {
  if (schedules.length === 0) return 'Sem horário definido'

  const groups = new Map<string, number[]>()

  schedules.forEach((schedule) => {
    const key = `${schedule.startTime}|${schedule.endTime ?? ''}`
    const current = groups.get(key) ?? []
    current.push(schedule.dayOfWeek)
    groups.set(key, current)
  })

  return Array.from(groups.entries())
    .map(([key, days]) => {
      const [startTime, endTime] = key.split('|')
      const dayText = days
        .sort((a, b) => a - b)
        .map((day) => weekdayLabels[day] ?? String(day))
        .join(', ')
      const timeText = endTime
        ? `${formatClassTime(startTime)}–${formatClassTime(endTime)}`
        : formatClassTime(startTime)

      return `${dayText} • ${timeText}`
    })
    .join(' · ')
}

export function getProfessorNames(professors: AttendanceProfessor[]) {
  if (professors.length === 0) return 'Professor não definido'
  return professors.map((professor) => professor.name).join(' / ')
}

export type StudentAttendanceSummary = {
  studentId: string
  presentCount: number
  totalCount: number
  percentage: number
  lastAttendance: null | {
    dateLabel: string
    time: string
    classId: string
  }
}

export function applyAttendanceToStudents(
  students: Student[],
  summaries: StudentAttendanceSummary[],
): Student[] {
  const byStudent = new Map(
    summaries.map((summary) => [summary.studentId, summary]),
  )

  return students.map((student) => {
    const summary = byStudent.get(student.id)

    if (!summary || summary.totalCount === 0) {
      return {
        ...student,
        attendance: '—',
        history: {
          ...student.history,
          attendanceCount: 0,
          lastAttendance: null,
        },
      }
    }

    return {
      ...student,
      attendance: `${summary.percentage}%`,
      history: {
        ...student.history,
        attendanceCount: summary.presentCount,
        lastAttendance: summary.lastAttendance,
      },
    }
  })
}
