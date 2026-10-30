import { requireSupabase } from '../../lib/supabase'

const PENDING_INVITE_KEY = 'tring:convite-pendente'
const INVITE_PATTERN = /^[0-9a-f]{64}$/

export function readPendingInvitation(): string | null {
  const url = new URL(window.location.href)
  const tokenFromUrl = url.searchParams.get('convite')

  if (tokenFromUrl !== null) {
    url.searchParams.delete('convite')
    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    )

    if (INVITE_PATTERN.test(tokenFromUrl)) {
      window.localStorage.setItem(PENDING_INVITE_KEY, tokenFromUrl)
      return tokenFromUrl
    }

    window.localStorage.removeItem(PENDING_INVITE_KEY)
    return null
  }

  const savedToken = window.localStorage.getItem(PENDING_INVITE_KEY)
  return savedToken && INVITE_PATTERN.test(savedToken) ? savedToken : null
}

export function clearPendingInvitation() {
  window.localStorage.removeItem(PENDING_INVITE_KEY)
}

export async function createStudentInvitation(
  studentId: string,
  email: string,
) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('tring_criar_convite_aluno', {
    p_aluno_id: studentId,
    p_email: email.trim().toLowerCase(),
  })

  if (error) throw new Error(error.message)
  if (typeof data !== 'string' || !INVITE_PATTERN.test(data)) {
    throw new Error('Não foi possível gerar o link de convite.')
  }

  const inviteUrl = new URL(window.location.origin + '/')
  inviteUrl.searchParams.set('convite', data)
  return inviteUrl.toString()
}

export async function acceptStudentInvitation(token: string) {
  const client = requireSupabase()
  const { data, error } = await client.rpc('tring_aceitar_convite_aluno', {
    p_token: token,
  })
  if (error) throw new Error(error.message)
  if (data !== true) throw new Error('O convite não pôde ser ativado.')
}
