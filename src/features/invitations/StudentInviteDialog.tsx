import { useState, type FormEvent } from 'react'
import { Check, Copy, Link2, X } from 'lucide-react'

import Button from '../../components/Button'
import { createUsernameInvitation } from './usernameAccess'
import './StudentInviteDialog.css'

type Props = {
  studentId: string
  studentName: string
  hasPortalAccess: boolean
  onClose: () => void
}

function StudentInviteDialog({
  studentId,
  studentName,
  hasPortalAccess,
  onClose,
}: Props) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const createdLink = await createUsernameInvitation(
        studentId,
        hasPortalAccess,
      )
      setLink(createdLink)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Não foi possível gerar o convite.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setError('Selecione o link abaixo e copie manualmente.')
    }
  }

  return (
    <div className="invite-overlay" onClick={onClose} role="presentation">
      <section
        aria-labelledby="invite-modal-title"
        aria-modal="true"
        className="invite-dialog"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="invite-dialog__header">
          <div className="invite-dialog__icon">
            <Link2 aria-hidden="true" size={21} />
          </div>
          <button aria-label="Fechar" onClick={onClose} type="button">
            <X aria-hidden="true" size={20} />
          </button>
        </header>

        <h2 id="invite-modal-title">
          {hasPortalAccess ? 'Recuperar acesso' : 'Convidar aluno'}
        </h2>
        <p>{studentName}</p>

        {!link ? (
          <form className="invite-dialog__form" onSubmit={handleGenerate}>
            <div className="invite-dialog__hint">
              <strong>
                {hasPortalAccess ? 'Recuperação de senha' : 'Primeiro acesso'}
              </strong>
              <span>
                O link funciona uma vez, por 48 horas. Envie apenas para o aluno
                ou responsável.
              </span>
            </div>
            {error && (
              <p className="invite-dialog__error" role="alert">
                {error}
              </p>
            )}
            <Button disabled={loading} type="submit">
              {loading
                ? 'Gerando...'
                : hasPortalAccess
                  ? 'Gerar recuperação'
                  : 'Gerar convite'}
            </Button>
          </form>
        ) : (
          <div className="invite-dialog__result">
            <div className="invite-dialog__success">
              <Check aria-hidden="true" size={18} />
              Link pronto para enviar
            </div>
            <p>Envie o link ao aluno ou responsável.</p>
            <label htmlFor="invite-link">
              Link pessoal (válido por 48 horas)
            </label>
            <textarea
              id="invite-link"
              onFocus={(event) => event.currentTarget.select()}
              readOnly
              rows={3}
              value={link}
            />
            {error && (
              <p className="invite-dialog__error" role="alert">
                {error}
              </p>
            )}
            <Button onClick={handleCopy} type="button">
              {copied ? (
                <Check aria-hidden="true" size={17} />
              ) : (
                <Copy aria-hidden="true" size={17} />
              )}
              {copied ? 'Link copiado' : 'Copiar link'}
            </Button>
            <small>
              Se gerar outro convite para este aluno, o link anterior deixa de
              funcionar.
            </small>
          </div>
        )}
      </section>
    </div>
  )
}

export default StudentInviteDialog
