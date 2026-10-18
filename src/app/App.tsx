import Button from '../components/Button'
import Card from '../components/Card'
import './App.css'

const menuItems = [
  'Visão geral',
  'Alunos',
  'Turmas',
  'Chamada',
  'Financeiro',
  'Graduação',
  'Ranking',
  'Comunicados',
]

const summaryItems = [
  {
    label: 'Alunos ativos',
    value: '84',
    detail: '+3 neste mês',
    status: 'neutral',
  },
  {
    label: 'A receber',
    value: 'R$ 2.148',
    detail: '22 mensalidades',
    status: 'warning',
  },
  {
    label: 'Recebido',
    value: 'R$ 5.720',
    detail: '62 pagamentos',
    status: 'success',
  },
  {
    label: 'Em atraso',
    value: 'R$ 780',
    detail: '8 alunos',
    status: 'danger',
  },
]

function App() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand__mark" aria-hidden="true">
            M
          </div>

          <div className="brand__text">
            <strong>Mensalize</strong>
            <span>Gestão simples</span>
          </div>
        </div>

        <nav className="sidebar__nav" aria-label="Navegação principal">
          {menuItems.map((item, index) => (
            <button
              className={`sidebar__item ${
                index === 0 ? 'sidebar__item--active' : ''
              }`}
              key={item}
              type="button"
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar__footer">
          <span>Academia Exemplo</span>
          <small>Professor</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="eyebrow">Visão geral</span>
            <h1>Olá, Brayan</h1>
            <p>Acompanhe o que precisa da sua atenção hoje.</p>
          </div>

          <Button>Novo aluno</Button>
        </header>

        <section className="summary-grid" aria-label="Resumo da academia">
          {summaryItems.map((item) => (
            <Card className="summary-card" key={item.label}>
              <span className="summary-card__label">{item.label}</span>

              <strong className="summary-card__value">{item.value}</strong>

              <span
                className={`summary-card__detail summary-card__detail--${item.status}`}
              >
                {item.detail}
              </span>
            </Card>
          ))}
        </section>

        <div className="dashboard-grid">
          <Card className="finance-card">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Financeiro</span>
                <h2>Mensalidades</h2>
              </div>

              <Button variant="secondary">Ver financeiro</Button>
            </div>

            <div className="finance-progress">
              <div className="finance-progress__header">
                <span>Recebido neste mês</span>
                <strong>73%</strong>
              </div>

              <div
                className="finance-progress__track"
                aria-label="73% das mensalidades recebidas"
              >
                <div className="finance-progress__bar" />
              </div>

              <p>
                R$ 5.720 recebidos de um total previsto de{' '}
                <strong>R$ 7.868</strong>.
              </p>
            </div>

            <div className="finance-list">
              <div className="finance-list__item">
                <div>
                  <strong>João Silva</strong>
                  <span>Mensalidade de outubro</span>
                </div>

                <span className="status status--success">Pago</span>
              </div>

              <div className="finance-list__item">
                <div>
                  <strong>Lucas Ferreira</strong>
                  <span>Venceu em 10 de outubro</span>
                </div>

                <span className="status status--danger">Atrasado</span>
              </div>

              <div className="finance-list__item">
                <div>
                  <strong>Mariana Costa</strong>
                  <span>Vence em 20 de outubro</span>
                </div>

                <span className="status status--warning">Pendente</span>
              </div>
            </div>
          </Card>

          <Card className="quick-actions">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Atalhos</span>
                <h2>Ações rápidas</h2>
              </div>
            </div>

            <div className="quick-actions__list">
              <button type="button">
                <strong>Adicionar aluno</strong>
                <span>Cadastre um novo aluno</span>
              </button>

              <button type="button">
                <strong>Fazer chamada</strong>
                <span>Registre as presenças da turma</span>
              </button>

              <button type="button">
                <strong>Registrar pagamento</strong>
                <span>Atualize uma mensalidade</span>
              </button>
            </div>
          </Card>
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Navegação mobile">
        <button
          className="mobile-nav__item mobile-nav__item--active"
          type="button"
        >
          Visão
        </button>

        <button className="mobile-nav__item" type="button">
          Alunos
        </button>

        <button className="mobile-nav__item" type="button">
          Financeiro
        </button>

        <button className="mobile-nav__item" type="button">
          Mais
        </button>
      </nav>
    </div>
  )
}

export default App
