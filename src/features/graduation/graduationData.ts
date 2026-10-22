import type { AcademyCatalogs } from '../students/academyCatalogs'
import type { Student } from '../students/studentsData'

export type GraduationHistoryEntry = {
  id: string
  studentId: string
  previousGraduationId: string | null
  previousGrade: number
  graduationId: string
  grade: number
  eventDate: string
  note: string | null
  createdAt: string
}

export type GraduationUpdateInput = {
  studentId: string
  graduationId: string
  grade: number
  eventDate: string
  note: string
}

export type GraduationUpdateResult = {
  studentId: string
  graduationId: string
  grade: number
}

export function getGradeLabel(grade: number) {
  if (grade <= 0) return 'Sem grau'
  return `${grade}º grau`
}

export function getGraduationMaxGrade(
  catalogs: AcademyCatalogs,
  graduationId: string | null,
) {
  if (!graduationId) return 4

  return (
    catalogs.graduations.find((item) => item.id === graduationId)?.maxGrade ?? 4
  )
}

export function getGraduationProgressLabel(
  student: Student,
  catalogs: AcademyCatalogs,
) {
  if (!student.graduationId) return 'Definir graduação'

  const maxGrade = getGraduationMaxGrade(catalogs, student.graduationId)

  if (student.grade < maxGrade) {
    return `Próximo passo: ${getGradeLabel(student.grade + 1)}`
  }

  return 'Revisar próxima graduação'
}

export function applyGraduationToStudents(
  students: Student[],
  history: GraduationHistoryEntry[],
) {
  const latestByStudent = new Map<string, GraduationHistoryEntry>()

  history.forEach((entry) => {
    if (!latestByStudent.has(entry.studentId)) {
      latestByStudent.set(entry.studentId, entry)
    }
  })

  return students.map((student) => {
    const latest = latestByStudent.get(student.id)

    return {
      ...student,
      history: {
        ...student.history,
        lastGraduation: latest
          ? {
              dateLabel: new Intl.DateTimeFormat('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                timeZone: 'UTC',
              }).format(new Date(`${latest.eventDate}T12:00:00Z`)),
              graduationId: latest.graduationId,
            }
          : student.history.lastGraduation,
      },
    }
  })
}

export function getCurrentMonthEvolutionCount(
  history: GraduationHistoryEntry[],
) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()

  return history.filter((entry) => {
    const date = new Date(`${entry.eventDate}T12:00:00`)
    return date.getFullYear() === year && date.getMonth() === month
  }).length
}
