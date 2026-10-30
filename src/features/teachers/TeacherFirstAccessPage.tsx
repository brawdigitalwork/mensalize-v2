import { useState, type FormEvent } from 'react'
import { LockKeyhole } from 'lucide-react'
import Button from '../../components/Button'
import { BRAND } from '../../config/brand'
import './TeacherFirstAccessPage.css'

type Props = { onSave: (password: string) => Promise<void> }

export default function TeacherFirstAccessPage({ onSave }: Props) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      password.length < 10 ||
      !/[a-zA-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError('Use pelo menos 10 caracteres, com letras e números.')
      return
    }
    if (password !== confirmation) {
      setError('As senhas não conferem.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSave(password)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Não foi possível salvar a senha.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="teacher-access-layout">
      <form className="teacher-access-card" onSubmit={submit}>
        <div className="teacher-access-brand">
          <div>{BRAND.mark}</div>
          <strong>{BRAND.name}</strong>
        </div>
        <div className="teacher-access-icon">
          <LockKeyhole size={23} aria-hidden="true" />
        </div>
        <h1>Crie sua senha</h1>
        <p>Seu acesso de professor está quase pronto.</p>
        <label>
          Senha
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label>
          Confirmar senha
          <input
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </label>
        {error && (
          <p className="teacher-access-error" role="alert">
            {error}
          </p>
        )}
        <Button disabled={busy} type="submit">
          {busy ? 'Salvando...' : 'Começar'}
        </Button>
      </form>
    </main>
  )
}
