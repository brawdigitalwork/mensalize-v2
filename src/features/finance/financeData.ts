import type { FinanceStatus, Student } from '../students/studentsData'

export type ChargeStatus =
  'paga' | 'pendente' | 'vence_hoje' | 'em_atraso' | 'cancelada'

export type FinanceCharge = {
  id: string
  studentId: string
  competence: string
  amount: number
  dueDate: string
  paidAmount: number
  balance: number
  status: ChargeStatus
  lastPaymentAt: string | null
}

export type PaymentMethod =
  'pix' | 'dinheiro' | 'cartao' | 'transferencia' | 'outro'

export type FinancePayment = {
  id: string
  studentId: string
  chargeId: string
  amount: number
  method: PaymentMethod
  paidAt: string
  note: string | null
}

export type FinanceDashboardData = {
  monthStart: string
  monthLabel: string
  currentCharges: FinanceCharge[]
  overdueCharges: FinanceCharge[]
  recentPayments: FinancePayment[]
  receivedThisMonth: number
}

export type StudentFinanceData = {
  charges: FinanceCharge[]
  payments: FinancePayment[]
}

export const emptyFinanceDashboard: FinanceDashboardData = {
  monthStart: '',
  monthLabel: '',
  currentCharges: [],
  overdueCharges: [],
  recentPayments: [],
  receivedThisMonth: 0,
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

export function formatPaymentDateTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function getPaymentMethodLabel(method: PaymentMethod) {
  const labels: Record<PaymentMethod, string> = {
    pix: 'Pix',
    dinheiro: 'Dinheiro',
    cartao: 'Cartão',
    transferencia: 'Transferência',
    outro: 'Outro',
  }

  return labels[method]
}

export function getFinanceSummary(data: FinanceDashboardData) {
  const expected = data.currentCharges
    .filter((charge) => charge.status !== 'cancelada')
    .reduce((total, charge) => total + charge.amount, 0)

  const open = data.currentCharges
    .filter((charge) => !['paga', 'cancelada'].includes(charge.status))
    .reduce((total, charge) => total + charge.balance, 0)

  const pendingCount = data.currentCharges.filter((charge) =>
    ['pendente', 'vence_hoje', 'em_atraso'].includes(charge.status),
  ).length

  const dueTodayCount = data.currentCharges.filter(
    (charge) => charge.status === 'vence_hoje',
  ).length

  const overdueAmount = data.overdueCharges.reduce(
    (total, charge) => total + charge.balance,
    0,
  )

  const overdueStudentIds = new Set(
    data.overdueCharges.map((charge) => charge.studentId),
  )

  return {
    expected,
    received: data.receivedThisMonth,
    open,
    pendingCount,
    dueTodayCount,
    overdueAmount,
    overdueStudents: overdueStudentIds.size,
    receivedPercent:
      expected > 0
        ? Math.min(100, Math.round((data.receivedThisMonth / expected) * 100))
        : 0,
  }
}

export function getStudentFinanceStatus(
  studentId: string,
  data: FinanceDashboardData,
): FinanceStatus {
  if (data.overdueCharges.some((charge) => charge.studentId === studentId)) {
    return 'Em atraso'
  }

  const currentCharge = data.currentCharges.find(
    (charge) => charge.studentId === studentId,
  )

  if (!currentCharge || currentCharge.status === 'cancelada') {
    return 'Sem histórico'
  }

  if (currentCharge.status === 'vence_hoje') return 'Vence hoje'
  return 'Em dia'
}

export function applyFinanceToStudents(
  students: Student[],
  data: FinanceDashboardData,
) {
  return students.map((student) => {
    const finance = getStudentFinanceStatus(student.id, data)
    const lastPayment = data.recentPayments.find(
      (payment) => payment.studentId === student.id,
    )

    return {
      ...student,
      finance,
      history: {
        ...student.history,
        lastPayment: lastPayment
          ? {
              dateLabel: formatPaymentDateTime(lastPayment.paidAt),
              method: getPaymentMethodLabel(lastPayment.method),
              amount: lastPayment.amount,
            }
          : student.history.lastPayment,
      },
    }
  })
}
