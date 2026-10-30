export type FinanceStatus =
  'Sem histórico' | 'Em dia' | 'Em atraso' | 'Vence hoje'
export type StudentStatus = 'Ativo' | 'Inativo'

export type StudentHistory = {
  attendanceCount: number
  lastAttendance: null | {
    dateLabel: string
    time: string
    classId: string | null
  }
  lastPayment: null | {
    dateLabel: string
    method: string
    amount: number
  }
  lastGraduation: null | {
    dateLabel: string
    graduationId: string
  }
}

export type Student = {
  id: string
  name: string
  initials: string
  phone: string
  classId: string | null
  graduationId: string | null
  modalityId: string
  grade: number
  finance: FinanceStatus
  status: StudentStatus
  attendance: string
  monthlyFee: number
  dueDay: number
  createdAt: string
  history: StudentHistory
  hasPortalAccess?: boolean
}

export function createEmptyStudentHistory(): StudentHistory {
  return {
    attendanceCount: 0,
    lastAttendance: null,
    lastPayment: null,
    lastGraduation: null,
  }
}

export function getStudentInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function formatStudentPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)

  if (digits.length <= 2) return digits
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}
