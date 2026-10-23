import type { GraduationHistoryEntry } from '../graduation/graduationData'
import type { StudentFinanceData } from '../finance/financeData'
import type { Student } from '../students/studentsData'

export type StudentPortalSchedule = {
  id: string
  dayOfWeek: number
  startTime: string
  endTime: string | null
}

export type StudentPortalProfessor = {
  id: string
  name: string
}

export type StudentPortalClass = {
  id: string
  name: string
  schedules: StudentPortalSchedule[]
  professors: StudentPortalProfessor[]
}

export type StudentPortalAttendanceRecord = {
  id: string
  callId: string
  date: string
  time: string
  status: 'presente' | 'falta'
}

export type StudentPortalAttendance = {
  presentCount: number
  totalCount: number
  percentage: number
  recent: StudentPortalAttendanceRecord[]
}

export type StudentPortalData = {
  student: Student
  classInfo: StudentPortalClass | null
  finance: StudentFinanceData
  attendance: StudentPortalAttendance
  graduationHistory: GraduationHistoryEntry[]
}

export type NextTraining = {
  dayLabel: string
  dateLabel: string
  timeLabel: string
  relativeLabel: string
}

const weekdayLong: Record<number, string> = {
  1: 'segunda-feira',
  2: 'terça-feira',
  3: 'quarta-feira',
  4: 'quinta-feira',
  5: 'sexta-feira',
  6: 'sábado',
  7: 'domingo',
}

export function getIsoWeekday(date: Date) {
  const day = date.getDay()
  return day === 0 ? 7 : day
}

function dateAtLocalTime(base: Date, startTime: string) {
  const [hours, minutes] = startTime.split(':').map(Number)
  const date = new Date(base)
  date.setHours(hours || 0, minutes || 0, 0, 0)
  return date
}

export function getNextTraining(
  schedules: StudentPortalSchedule[],
  now = new Date(),
): NextTraining | null {
  if (schedules.length === 0) return null

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const currentWeekday = getIsoWeekday(now)

  const candidates = schedules.flatMap((schedule) => {
    let daysAhead = schedule.dayOfWeek - currentWeekday
    if (daysAhead < 0) daysAhead += 7

    let targetDay = new Date(today)
    targetDay.setDate(today.getDate() + daysAhead)
    let target = dateAtLocalTime(targetDay, schedule.startTime)

    if (target <= now) {
      targetDay = new Date(targetDay)
      targetDay.setDate(targetDay.getDate() + 7)
      target = dateAtLocalTime(targetDay, schedule.startTime)
    }

    return [{ schedule, target }]
  })

  const next = candidates.sort(
    (a, b) => a.target.getTime() - b.target.getTime(),
  )[0]

  if (!next) return null

  const diffDays = Math.round(
    (new Date(next.target).setHours(0, 0, 0, 0) - today.getTime()) / 86_400_000,
  )

  const relativeLabel =
    diffDays === 0 ? 'Hoje' : diffDays === 1 ? 'Amanhã' : 'Próximo treino'

  return {
    dayLabel: weekdayLong[getIsoWeekday(next.target)] ?? 'Próximo treino',
    dateLabel: new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
    }).format(next.target),
    timeLabel: next.schedule.startTime.slice(0, 5),
    relativeLabel,
  }
}

export function formatPortalDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(`${value}T12:00:00`))
}
