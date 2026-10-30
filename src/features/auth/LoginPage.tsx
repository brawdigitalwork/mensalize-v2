import { useState, type FormEvent } from 'react'
import { LockKeyhole, LogIn, UserRound } from 'lucide-react'

import Button from '../../components/Button'
import { BRAND } from '../../config/brand'
import './LoginPage.css'

type LoginPageProps = {
  configurationMissing?: boolean
  error?: string
  loading?: boolean
  onLogin: (email: string, password: string) => Promise<void>
}

function LoginPage({
  configurationMissing = false,
  error,
  loading = false,
  onLogin,
}: LoginPageProps) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onLogin(identifier.trim(), password)
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <div className="login-brand__mark" aria-hidden="true">
            {BRAND.mark}
          </div>
          <div>
            <strong>{BRAND.name}</strong>
            <span>{BRAND.tagline}</span>
          </div>
        </div>

        <div className="login-copy">
          <span>Seu acesso ao Tring</span>
          <h1>Entre no Tring</h1>
          <p>Use seus dados para entrar.</p>
        </div>

        {configurationMissing ? (
          <div className="login-config-warning">
            <strong>Configuração do Supabase pendente</strong>
            <span>
              Crie o arquivo <code>.env.local</code> com a URL do projeto e a
              publishable key antes de entrar.
            </span>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <label>
              <span>Usuário ou e-mail</span>
              <div className="login-input">
                <UserRound aria-hidden="true" size={17} />
                <input
                  autoComplete="username"
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="seu.usuario ou seu@email.com"
                  required
                  type="text"
                  value={identifier}
                />
              </div>
            </label>

            <label>
              <span>Senha</span>
              <div className="login-input">
                <LockKeyhole aria-hidden="true" size={17} />
                <input
                  autoComplete="current-password"
                  minLength={6}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </div>
            </label>

            {error && <div className="login-error">{error}</div>}

            <Button disabled={loading} type="submit">
              <LogIn aria-hidden="true" size={17} />
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        )}
      </section>
    </main>
  )
}

export default LoginPage
