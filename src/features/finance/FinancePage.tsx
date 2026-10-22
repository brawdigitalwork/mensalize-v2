import { useMemo, useState, type FormEvent } from 'react'

import {
  AlertCircle,
  CheckCircle2,
  CircleDollarSign,
  CreditCard,
  Search,
  WalletCards,
} from 'lucide-react'

import Button from '../../components/Button'
import type { Student } from '../students/studentsData'
import {
  formatCurrency,
  formatPaymentDateTime,
  formatShortDate,
  getFinanceSummary,
  getPaymentMethodLabel,
  type FinanceCharge,
  type FinanceDashboardData,
  type PaymentMethod,
} from './financeData'
import './FinancePage.css'

type FinancePageProps = {
  data: FinanceDashboardData
  error?: string
  students: Student[]
  onRegisterPayment: (
    charge: FinanceCharge,
    amount: number,
    method: PaymentMethod,
  ) => Promise<void>
}

const methods: PaymentMethod[] = [
  'pix',
  'dinheiro',
  'cartao',
  'transferencia',
  'outro',
]

function getStudentName(students: Student[], studentId: string) {
  return students.find((student) => student.id === studentId)?.name ?? 'Aluno'
}

function getStatusLabel(status: FinanceCharge['status']) {
  const labels: Record<FinanceCharge['status'], string> = {
    paga: 'Pago',
    pendente: 'Em aberto',
    vence_hoje: 'Vence hoje',
    em_atraso: 'Em atraso',
    cancelada: 'Cancelada',
  }

  return labels[status]
}

function FinancePage({
  data,
  error,
  students,
  onRegisterPayment,
}: FinancePageProps) {
  const [query, setQuery] = useState('')
  const [selectedCharge, setSelectedCharge] = useState<FinanceCharge | null>(
    null,
  )
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('pix')
  const [saving, setSaving] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const summary = getFinanceSummary(data)
  const charges = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR')

    return data.currentCharges.filter((charge) => {
      const name = getStudentName(students, charge.studentId)
      return !normalized || name.toLocaleLowerCase('pt-BR').includes(normalized)
    })
  }, [data.currentCharges, query, students])

  function openPayment(charge: FinanceCharge) {
    setSelectedCharge(charge)
    setAmount(String(charge.balance.toFixed(2)).replace('.', ','))
    setMethod('pix')
    setPaymentError('')
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedCharge) return

    const numericAmount = Number(amount.replace(',', '.'))
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setPaymentError('Informe um valor válido.')
      return
    }

    if (numericAmount > selectedCharge.balance) {
      setPaymentError('O valor não pode ser maior que o saldo em aberto.')
      return
    }

    setSaving(true)
    setPaymentError('')

    try {
      await onRegisterPayment(selectedCharge, numericAmount, method)
      setSelectedCharge(null)
    } catch (paymentSaveError) {
      setPaymentError(
        paymentSaveError instanceof Error
          ? paymentSaveError.message
          : 'Não foi possível registrar o pagamento.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="finance-page">
      <header className="finance-page__heading">
        <div>
          <span className="finance-page__eyebrow">Gestão financeira</span>
          <h1>Financeiro</h1>
          <p>Mensalidades, atrasos e pagamentos reais da academia.</p>
        </div>
      </header>

      {error && <div className="finance-alert">{error}</div>}

      <section className="finance-metrics">
        <article>
          <span>Previsto em {data.monthLabel || 'este mês'}</span>
          <strong>{formatCurrency(summary.expected)}</strong>
          <small>{data.currentCharges.length} mensalidades geradas</small>
        </article>
        <article>
          <span>Recebido no mês</span>
          <strong>{formatCurrency(summary.received)}</strong>
          <small>{summary.receivedPercent}% do previsto</small>
        </article>
        <article>
          <span>Em aberto</span>
          <strong>{formatCurrency(summary.open)}</strong>
          <small>{summary.pendingCount} cobranças pendentes</small>
        </article>
        <article className="finance-metric--danger">
          <span>Em atraso</span>
          <strong>{formatCurrency(summary.overdueAmount)}</strong>
          <small>{summary.overdueStudents} alunos</small>
        </article>
      </section>

      <div className="finance-layout">
        <section className="finance-workspace">
          <div className="finance-workspace__header">
            <div>
              <span>Cobranças</span>
              <h2>{data.monthLabel || 'Mês atual'}</h2>
            </div>

            <label className="finance-search">
              <Search aria-hidden="true" size={17} />
              <input
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar aluno..."
                type="search"
                value={query}
              />
            </label>
          </div>

          <div className="finance-charge-list">
            {charges.length > 0 ? (
              charges.map((charge) => (
                <article className="finance-charge" key={charge.id}>
                  <div className="finance-charge__student">
                    <strong>
                      {getStudentName(students, charge.studentId)}
                    </strong>
                    <span>Vence em {formatShortDate(charge.dueDate)}</span>
                  </div>

                  <div>
                    <span>Mensalidade</span>
                    <strong>{formatCurrency(charge.amount)}</strong>
                  </div>

                  <div>
                    <span>Saldo</span>
                    <strong>{formatCurrency(charge.balance)}</strong>
                  </div>

                  <span
                    className={`finance-status finance-status--${charge.status}`}
                  >
                    {getStatusLabel(charge.status)}
                  </span>

                  <div className="finance-charge__action">
                    {!['paga', 'cancelada'].includes(charge.status) ? (
                      <Button onClick={() => openPayment(charge)}>
                        Registrar pagamento
                      </Button>
                    ) : (
                      <CheckCircle2 aria-hidden="true" size={20} />
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="finance-empty">
                <WalletCards aria-hidden="true" size={24} />
                <strong>Nenhuma cobrança encontrada</strong>
                <span>As mensalidades do mês aparecerão aqui.</span>
              </div>
            )}
          </div>
        </section>

        <aside className="finance-side">
          <section className="finance-side-card">
            <header>
              <CircleDollarSign aria-hidden="true" size={20} />
              <div>
                <span>Recebimentos</span>
                <h2>Recentes</h2>
              </div>
            </header>

            <div className="finance-payment-list">
              {data.recentPayments.length > 0 ? (
                data.recentPayments.map((payment) => (
                  <div className="finance-payment" key={payment.id}>
                    <div>
                      <strong>
                        {getStudentName(students, payment.studentId)}
                      </strong>
                      <span>
                        {getPaymentMethodLabel(payment.method)} •{' '}
                        {formatPaymentDateTime(payment.paidAt)}
                      </span>
                    </div>
                    <strong>{formatCurrency(payment.amount)}</strong>
                  </div>
                ))
              ) : (
                <p className="finance-side-empty">
                  Nenhum pagamento registrado.
                </p>
              )}
            </div>
          </section>

          <section className="finance-side-card finance-side-card--danger">
            <header>
              <AlertCircle aria-hidden="true" size={20} />
              <div>
                <span>Atenção</span>
                <h2>Em atraso</h2>
              </div>
            </header>
            <strong>{summary.overdueStudents} alunos</strong>
            <p>{formatCurrency(summary.overdueAmount)} em saldo vencido.</p>
          </section>
        </aside>
      </div>

      {selectedCharge && (
        <div className="payment-modal-backdrop" role="presentation">
          <section
            aria-labelledby="payment-title"
            aria-modal="true"
            className="payment-modal"
            role="dialog"
          >
            <header>
              <div className="payment-modal__icon">
                <CreditCard aria-hidden="true" size={20} />
              </div>
              <div>
                <span>Registrar pagamento</span>
                <h2 id="payment-title">
                  {getStudentName(students, selectedCharge.studentId)}
                </h2>
                <p>Saldo atual: {formatCurrency(selectedCharge.balance)}</p>
              </div>
            </header>

            <form onSubmit={submitPayment}>
              <label>
                <span>Valor recebido</span>
                <input
                  inputMode="decimal"
                  onChange={(event) => setAmount(event.target.value)}
                  value={amount}
                />
              </label>

              <label>
                <span>Forma de pagamento</span>
                <select
                  onChange={(event) =>
                    setMethod(event.target.value as PaymentMethod)
                  }
                  value={method}
                >
                  {methods.map((item) => (
                    <option key={item} value={item}>
                      {getPaymentMethodLabel(item)}
                    </option>
                  ))}
                </select>
              </label>

              {paymentError && (
                <div className="payment-modal__error">{paymentError}</div>
              )}

              <div className="payment-modal__actions">
                <Button
                  disabled={saving}
                  onClick={() => setSelectedCharge(null)}
                  type="button"
                  variant="secondary"
                >
                  Cancelar
                </Button>
                <Button disabled={saving} type="submit">
                  {saving ? 'Registrando...' : 'Confirmar pagamento'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export default FinancePage
