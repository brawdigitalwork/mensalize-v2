import { useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Mail, Plus, Users } from 'lucide-react'
import Button from '../../components/Button'
import type { AcademyCatalogs } from '../students/academyCatalogs'
import type { Teacher, TeacherInput } from './teachersRepository'
import './TeachersPage.css'

type Props = {
  catalogs: AcademyCatalogs
  teachers: Teacher[]
  loading: boolean
  error: string
  onSave: (input: TeacherInput, existing?: Teacher) => Promise<void>
  onInvite: (teacher: Teacher) => Promise<void>
}

const empty: TeacherInput = {
  name: '',
  phone: '',
  email: '',
  active: true,
  classIds: [],
}

export default function TeachersPage({
  catalogs,
  teachers,
  loading,
  error,
  onSave,
  onInvite,
}: Props) {
  const [editing, setEditing] = useState<Teacher | 'new' | null>(null)
  const [form, setForm] = useState<TeacherInput>(empty)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [inviting, setInviting] = useState<string | null>(null)

  function openNew() {
    setEditing('new')
    setForm({ ...empty, classIds: [] })
    setFormError('')
    setNotice('')
  }

  function openEdit(teacher: Teacher) {
    setEditing(teacher)
    setForm({
      name: teacher.name,
      phone: teacher.phone,
      email: teacher.email,
      active: teacher.active,
      classIds: [...teacher.classIds],
    })
    setFormError('')
    setNotice('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      await onSave(form, editing && editing !== 'new' ? editing : undefined)
      setEditing(null)
      setNotice('Professor salvo.')
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : 'Não foi possível salvar.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleInvite(teacher: Teacher) {
    setInviting(teacher.id)
    setNotice('')
    setFormError('')
    try {
      await onInvite(teacher)
      setNotice(`Convite enviado para ${teacher.email}.`)
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : 'Não foi possível enviar.',
      )
    } finally {
      setInviting(null)
    }
  }

  const activeCount = teachers.filter((teacher) => teacher.active).length

  return (
    <section className="teachers-page">
      <header className="teachers-head">
        <div>
          <span className="page-label">Equipe</span>
          <h1>Professores</h1>
          <p>{activeCount} ativo(s) na academia</p>
        </div>
        {!editing && (
          <Button onClick={openNew}>
            <Plus size={17} aria-hidden="true" /> Novo professor
          </Button>
        )}
      </header>

      {notice && (
        <p className="teachers-notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="teachers-error" role="alert">
          {error}
        </p>
      )}
      {formError && (
        <p className="teachers-error" role="alert">
          {formError}
        </p>
      )}

      {editing ? (
        <div className="teachers-editor">
          <button
            className="teachers-back"
            type="button"
            onClick={() => setEditing(null)}
          >
            <ArrowLeft size={17} aria-hidden="true" /> Voltar à equipe
          </button>
          <h2>
            {editing === 'new' ? 'Novo professor' : `Editar ${editing.name}`}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="teachers-fields">
              <label>
                Nome completo
                <input
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Nome do professor"
                />
              </label>
              <label>
                WhatsApp
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  placeholder="(31) 99999-9999"
                />
              </label>
              <label>
                E-mail de acesso
                <input
                  type="email"
                  value={form.email}
                  disabled={editing !== 'new' && editing.hasAccess}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="professor@exemplo.com"
                />
              </label>
            </div>
            <h3>Turmas do professor</h3>
            <p className="teachers-help">
              Selecione as turmas que ele vai acompanhar.
            </p>
            <div className="teachers-class-grid">
              {catalogs.classes.map((academyClass) => {
                const checked = form.classIds.includes(academyClass.id)
                return (
                  <label
                    key={academyClass.id}
                    className={`teachers-class-option ${checked ? 'is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          classIds: event.target.checked
                            ? [...form.classIds, academyClass.id]
                            : form.classIds.filter(
                                (id) => id !== academyClass.id,
                              ),
                        })
                      }
                    />
                    {academyClass.name}
                    {checked && <Check size={16} aria-hidden="true" />}
                  </label>
                )
              })}
            </div>
            {editing !== 'new' && (
              <label className="teachers-status">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) =>
                    setForm({ ...form, active: event.target.checked })
                  }
                />
                Professor ativo
              </label>
            )}
            <div className="teachers-actions">
              <Button disabled={busy} type="submit">
                {busy ? 'Salvando...' : 'Salvar professor'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setEditing(null)}
                type="button"
              >
                Cancelar
              </Button>
            </div>
          </form>
        </div>
      ) : loading ? (
        <div className="teachers-empty">Carregando equipe...</div>
      ) : teachers.length === 0 ? (
        <div className="teachers-empty">
          <Users size={28} aria-hidden="true" />{' '}
          <strong>Sua equipe começa aqui.</strong>
          <span>Cadastre o primeiro professor.</span>
        </div>
      ) : (
        <div className="teachers-list">
          {teachers.map((teacher) => (
            <article key={teacher.id} className="teachers-person">
              <div className="teachers-avatar" aria-hidden="true">
                {teacher.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part.charAt(0))
                  .join('')
                  .toUpperCase()}
              </div>
              <div className="teachers-info">
                <div className="teachers-name-row">
                  <h2>{teacher.name}</h2>
                  <span
                    className={
                      teacher.active ? 'teachers-active' : 'teachers-inactive'
                    }
                  >
                    {teacher.active ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                <p>
                  {teacher.classIds.length
                    ? teacher.classIds
                        .map(
                          (id) =>
                            catalogs.classes.find((item) => item.id === id)
                              ?.name,
                        )
                        .filter(Boolean)
                        .join(' · ')
                    : 'Nenhuma turma vinculada'}
                </p>
                <small>
                  {teacher.email || 'E-mail não cadastrado'} ·{' '}
                  {teacher.hasAccess ? 'Acesso vinculado' : 'Sem acesso'}
                </small>
              </div>
              <div className="teachers-person-actions">
                <button
                  type="button"
                  className="teachers-edit"
                  onClick={() => openEdit(teacher)}
                >
                  Editar
                </button>
                {!teacher.hasAccess && teacher.active && teacher.email && (
                  <button
                    type="button"
                    className="teachers-invite"
                    disabled={inviting === teacher.id}
                    onClick={() => void handleInvite(teacher)}
                  >
                    <Mail size={16} aria-hidden="true" />{' '}
                    {inviting === teacher.id ? 'Enviando...' : 'Enviar acesso'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
