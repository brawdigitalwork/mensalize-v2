import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  LogOut,
  Mail,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'

import Button from '../../components/Button'
import { BRAND } from '../../config/brand'
import './InviteAcceptancePage.css'

type Props = {
  user: User | null
  claiming: boolean
  claimError: string
  onCreateAccount: (email: string, password: string) => Promise<boolean>
  onLogin: (email: string, password: string) => Promise<boolean>
  onRetry: () => void
  onSwitchAccount: () => Promise<void>
  onDiscard: () => void
}

function InviteAcceptancePage({
  user,
  claiming,
  claimError,
  onCreateAccount,
  onLogin,
  onRetry,
  onSwitchAccount,
  onDiscard,
}: Props) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 8) {
      setError('Crie uma senha com pelo menos 8 caracteres.')
      return
    }
    setBusy(true)
    setError('')

    try {
      const hasSession =
        mode === 'signup'
          ? await onCreateAccount(email.trim(), password)
          : await onLogin(email.trim(), password)
      if (mode === 'signup' && !hasSession) setNeedsConfirmation(true)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Não foi possível continuar.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="invite-accept-page">
      <section className="invite-accept-card">
        <div className="invite-accept-brand">
          <span className="invite-accept-brand__mark">{BRAND.mark}</span>
          <div>
            <strong>{BRAND.name}</strong>
            <small>{BRAND.tagline}</small>
          </div>
        </div>

        {user ? (
          <div className="invite-accept-content">
            <span className="invite-accept-kicker">Seu primeiro acesso</span>
            <h1>
              {claiming && !claimError
                ? 'Ativando seu acesso...'
                : 'Vamos concluir seu acesso'}
            </h1>
            <p>
              Conta conectada: <strong>{user.email}</strong>
            </p>
            {claimError ? (
              <>
                <div className="invite-accept-error" role="alert">
                  {claimError}
                </div>
                <Button onClick={onRetry}>Tentar ativar novamente</Button>
                <Button onClick={onSwitchAccount} variant="secondary">
                  <LogOut size={16} /> Usar outro e-mail
                </Button>
              </>
            ) : (
              <div className="invite-accept-progress">
                <CheckCircle2 size={20} /> Conferindo convite e identidade...
              </div>
            )}
          </div>
        ) : needsConfirmation ? (
          <div className="invite-accept-content">
            <span className="invite-accept-kicker">Quase lá</span>
            <h1>Confirme seu e-mail</h1>
            <p>
              Enviamos as instruções de confirmação para{' '}
              <strong>{email}</strong>. Abra o e-mail e clique no link. Depois
              disso, o Tring ativa seu acesso automaticamente.
            </p>
            <p>Se você já confirmou, entre com sua senha.</p>
            <Button
              onClick={() => {
                setMode('login')
                setNeedsConfirmation(false)
              }}
              variant="secondary"
            >
              Já confirmei: entrar
            </Button>
          </div>
        ) : (
          <div className="invite-accept-content">
            <span className="invite-accept-kicker">Você foi convidado</span>
            <h1>Seu lugar no tatame também é aqui.</h1>
            <p>
              {mode === 'signup'
                ? 'Crie seu acesso para acompanhar treinos, mensalidades e graduação. Use o e-mail que a academia convidou.'
                : 'Já tem conta? Entre usando o e-mail que recebeu o convite.'}
            </p>
            <form className="invite-accept-form" onSubmit={handleSubmit}>
              <label>
                E-mail
                <div>
                  <Mail size={17} />
                  <input
                    autoComplete="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="seu@email.com"
                    required
                  />
                </div>
              </label>
              <label>
                Senha
                <div>
                  <LockKeyhole size={17} />
                  <input
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    minLength={8}
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>
              </label>
              {error && (
                <div className="invite-accept-error" role="alert">
                  {error}
                </div>
              )}
              <Button disabled={busy} type="submit">
                {busy
                  ? 'Continuando...'
                  : mode === 'signup'
                    ? 'Criar meu acesso'
                    : 'Entrar e ativar'}
                {!busy && <ArrowRight size={16} />}
              </Button>
            </form>
            <button
              className="invite-accept-toggle"
              onClick={() => {
                setMode(mode === 'signup' ? 'login' : 'signup')
                setError('')
              }}
              type="button"
            >
              {mode === 'signup'
                ? 'Já tenho conta: entrar'
                : 'Não tenho conta: criar acesso'}
            </button>
          </div>
        )}

        <button
          className="invite-accept-discard"
          onClick={onDiscard}
          type="button"
        >
          Sair do convite
        </button>
      </section>
    </main>
  )
}

export default InviteAcceptancePage
