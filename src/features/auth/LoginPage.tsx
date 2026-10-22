import { useState, type FormEvent } from 'react'
import { LockKeyhole, LogIn, Mail } from 'lucide-react'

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
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onLogin(email.trim(), password)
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
          <span>Acesso à gestão</span>
          <h1>Entre no Tring</h1>
          <p>Use o usuário proprietário criado no Supabase.</p>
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
              <span>E-mail</span>
              <div className="login-input">
                <Mail aria-hidden="true" size={17} />
                <input
                  autoComplete="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  required
                  type="email"
                  value={email}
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
