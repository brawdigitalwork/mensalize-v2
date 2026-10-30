import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  UserRound,
} from 'lucide-react'
import Button from '../../components/Button'
import { BRAND } from '../../config/brand'
import type { UsernameInvitation } from './usernameAccess'
import { USERNAME_PATTERN } from './usernameAccess'
import './InviteAcceptancePage.css'

type Props = {
  invitation: UsernameInvitation
  userIsLoggedIn: boolean
  onSwitchAccount: () => Promise<void>
  onSubmit: (password: string, username?: string) => Promise<string | null>
  onFinished: () => void
  onDiscard: () => void
}

function UsernameActivationPage({
  invitation,
  userIsLoggedIn,
  onSwitchAccount,
  onSubmit,
  onFinished,
  onDiscard,
}: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [createdUsername, setCreatedUsername] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const normalized = username.trim().toLowerCase()
    if (
      !invitation.reset &&
      (!USERNAME_PATTERN.test(normalized) || normalized.includes('..'))
    ) {
      setError(
        'Escolha um usuário de 4 a 30 caracteres, começando com letra. Sem espaços ou acentos.',
      )
      return
    }
    if (
      password.length < 10 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        'Sua senha precisa de 10 ou mais caracteres, com letras e números.',
      )
      return
    }
    if (password !== confirm) {
      setError('As senhas estão diferentes.')
      return
    }
    setSaving(true)
    try {
      const created = await onSubmit(
        password,
        invitation.reset ? undefined : normalized,
      )
      setCreatedUsername(created)
      setSuccess(true)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Não foi possível concluir o acesso.',
      )
    } finally {
      setSaving(false)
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
        <div className="invite-accept-content">
          <span className="invite-accept-kicker">
            {invitation.reset ? 'Recuperar acesso' : 'Bem-vindo ao Tring'}
          </span>
          <h1>
            {success
              ? 'Tudo pronto!'
              : invitation.reset
                ? 'Crie uma nova senha.'
                : 'Crie seu acesso'}
          </h1>
          {success ? (
            <>
              <div className="invite-accept-progress">
                <Check size={20} />{' '}
                {invitation.reset
                  ? 'Sua senha foi atualizada.'
                  : 'Seu usuário foi criado e vinculado à academia.'}
              </div>
              {createdUsername && (
                <p>
                  Seu usuário: <strong>{createdUsername}</strong>. Guarde esse
                  nome para entrar nas próximas vezes.
                </p>
              )}
              <p>Volte ao Tring e entre com seu usuário e senha.</p>
              <Button onClick={onFinished}>
                <ArrowRight size={17} /> Ir para o login
              </Button>
            </>
          ) : userIsLoggedIn ? (
            <>
              <p>
                Você já está conectado em outra conta. Para evitar misturar o
                acesso do aluno com o do proprietário, saia dela antes de
                continuar.
              </p>
              <Button
                disabled={switching}
                onClick={async () => {
                  setSwitching(true)
                  try {
                    await onSwitchAccount()
                  } finally {
                    setSwitching(false)
                  }
                }}
              >
                {switching ? 'Saindo...' : 'Trocar de conta'}
              </Button>
            </>
          ) : (
            <>
              <p>
                {invitation.reset
                  ? 'Defina uma nova senha.'
                  : 'Defina seu usuário e senha.'}
              </p>
              <form className="invite-accept-form" onSubmit={handleSubmit}>
                {!invitation.reset && (
                  <label>
                    Meu usuário
                    <div>
                      <UserRound size={17} />
                      <input
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={30}
                        placeholder="ex.: jude.bellingham"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                      />
                    </div>
                  </label>
                )}
                <label>
                  {invitation.reset ? 'Nova senha' : 'Minha senha'}
                  <div>
                    <KeyRound size={17} />
                    <input
                      autoComplete="new-password"
                      minLength={10}
                      maxLength={128}
                      type={showPassword ? 'text' : 'password'}
                      placeholder="No mínimo 10 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      aria-label={
                        showPassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      className="invite-accept-password-visibility"
                      onClick={() => setShowPassword(!showPassword)}
                      type="button"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </label>
                <label>
                  Confirmar senha
                  <div>
                    <KeyRound size={17} />
                    <input
                      autoComplete="new-password"
                      minLength={10}
                      maxLength={128}
                      type={showPassword ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      required
                    />
                  </div>
                </label>
                <small>
                  Use pelo menos 10 caracteres, com letras e números. Não
                  compartilhe sua senha com a academia.
                </small>
                {error && (
                  <div className="invite-accept-error" role="alert">
                    {error}
                  </div>
                )}
                <Button disabled={saving} type="submit">
                  {saving
                    ? 'Salvando...'
                    : invitation.reset
                      ? 'Salvar nova senha'
                      : 'Ativar meu acesso'}{' '}
                  <ArrowRight size={17} />
                </Button>
              </form>
            </>
          )}
        </div>
        {!success && (
          <button
            className="invite-accept-discard"
            onClick={onDiscard}
            type="button"
          >
            Cancelar
          </button>
        )}
      </section>
    </main>
  )
}

export default UsernameActivationPage
