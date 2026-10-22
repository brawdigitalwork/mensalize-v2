import { requireSupabase } from '../../lib/supabase'
import type {
  ChargeStatus,
  FinanceCharge,
  FinanceDashboardData,
  FinancePayment,
  PaymentMethod,
  StudentFinanceData,
} from './financeData'

type ChargeRow = {
  id: string
  academia_id: string
  aluno_id: string
  competencia: string
  valor: number | string
  vencimento: string
  valor_pago: number | string
  saldo: number | string
  status: ChargeStatus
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

function toMonthStart(date = new Date()) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  return `${year}-${month}-01`
}

function toNextMonthStart(date = new Date()) {
  return toMonthStart(new Date(date.getFullYear(), date.getMonth() + 1, 1))
}

function getMonthLabel(date = new Date()) {
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date)

  return label.charAt(0).toUpperCase() + label.slice(1)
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

export async function ensureCurrentMonthCharges(academyId: string) {
  const supabase = requireSupabase()
  const { error } = await supabase.rpc('gerar_mensalidades_mes', {
    target_academia_id: academyId,
    target_competencia: toMonthStart(),
  })

  if (error) throw error
}

export async function loadFinanceDashboard(
  academyId: string,
): Promise<FinanceDashboardData> {
  const supabase = requireSupabase()
  const now = new Date()
  const monthStart = toMonthStart(now)
  const nextMonthStart = toNextMonthStart(now)

  await ensureCurrentMonthCharges(academyId)

  const [currentResult, overdueResult, monthPaymentsResult, recentResult] =
    await Promise.all([
      supabase
        .from('mensalidades_status')
        .select(
          'id,academia_id,aluno_id,competencia,valor,vencimento,valor_pago,saldo,status,ultimo_pagamento_em',
        )
        .eq('academia_id', academyId)
        .eq('competencia', monthStart)
        .order('vencimento'),
      supabase
        .from('mensalidades_status')
        .select(
          'id,academia_id,aluno_id,competencia,valor,vencimento,valor_pago,saldo,status,ultimo_pagamento_em',
        )
        .eq('academia_id', academyId)
        .eq('status', 'em_atraso')
        .order('vencimento'),
      supabase
        .from('pagamentos')
        .select('valor')
        .eq('academia_id', academyId)
        .gte('pago_em', `${monthStart}T00:00:00`)
        .lt('pago_em', `${nextMonthStart}T00:00:00`),
      supabase
        .from('pagamentos')
        .select(
          'id,aluno_id,mensalidade_id,valor,forma_pagamento,pago_em,observacao',
        )
        .eq('academia_id', academyId)
        .order('pago_em', { ascending: false })
        .limit(8),
    ])

  if (currentResult.error) throw currentResult.error
  if (overdueResult.error) throw overdueResult.error
  if (monthPaymentsResult.error) throw monthPaymentsResult.error
  if (recentResult.error) throw recentResult.error

  return {
    monthStart,
    monthLabel: getMonthLabel(now),
    currentCharges: ((currentResult.data ?? []) as ChargeRow[]).map(mapCharge),
    overdueCharges: ((overdueResult.data ?? []) as ChargeRow[]).map(mapCharge),
    recentPayments: ((recentResult.data ?? []) as PaymentRow[]).map(mapPayment),
    receivedThisMonth: (
      (monthPaymentsResult.data ?? []) as Array<{ valor: number | string }>
    ).reduce((total, payment) => total + Number(payment.valor), 0),
  }
}

export async function loadStudentFinance(
  academyId: string,
  studentId: string,
): Promise<StudentFinanceData> {
  const supabase = requireSupabase()

  const [chargesResult, paymentsResult] = await Promise.all([
    supabase
      .from('mensalidades_status')
      .select(
        'id,academia_id,aluno_id,competencia,valor,vencimento,valor_pago,saldo,status,ultimo_pagamento_em',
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

export async function registerPayment(
  academyId: string,
  chargeId: string,
  amount: number,
  method: PaymentMethod,
  note = '',
) {
  const supabase = requireSupabase()
  const { error } = await supabase.rpc('registrar_pagamento', {
    target_academia_id: academyId,
    target_mensalidade_id: chargeId,
    target_valor: amount,
    target_forma_pagamento: method,
    target_observacao: note || null,
  })

  if (error) throw error
}
