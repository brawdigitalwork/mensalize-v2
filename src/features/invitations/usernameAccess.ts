import { requireSupabase } from '../../lib/supabase'

export const USERNAME_PATTERN = /^[a-z][a-z0-9._-]{3,29}$/
export const USERNAME_DOMAIN = 'alunos.tring.example'

const INVITE_KEY = 'tring:acesso-usuario-pendente'
const TOKEN_PATTERN = /^[0-9a-f]{64}$/

export type UsernameInvitation = { token: string; reset: boolean }

export function readUsernameInvitation(): UsernameInvitation | null {
  const url = new URL(window.location.href)
  const urlToken = url.searchParams.get('acesso')
  if (urlToken !== null) {
    const reset = url.searchParams.get('redefinir') === '1'
    url.searchParams.delete('acesso')
    url.searchParams.delete('redefinir')
    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    )
    if (!TOKEN_PATTERN.test(urlToken)) {
      window.sessionStorage.removeItem(INVITE_KEY)
      return null
    }
    window.localStorage.removeItem('tring:convite-pendente')
    const invitation = { token: urlToken, reset }
    window.sessionStorage.setItem(INVITE_KEY, JSON.stringify(invitation))
    return invitation
  }
  try {
    const stored = window.sessionStorage.getItem(INVITE_KEY)
    if (!stored) return null
    const parsed: unknown = JSON.parse(stored)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'token' in parsed &&
      typeof parsed.token === 'string' &&
      TOKEN_PATTERN.test(parsed.token) &&
      'reset' in parsed &&
      typeof parsed.reset === 'boolean'
    ) {
      return { token: parsed.token, reset: parsed.reset }
    }
  } catch {
    // Um estado local incorreto nunca autoriza acesso.
  }
  window.sessionStorage.removeItem(INVITE_KEY)
  return null
}

export function clearUsernameInvitation() {
  window.sessionStorage.removeItem(INVITE_KEY)
}

export async function createUsernameInvitation(
  studentId: string,
  reset: boolean,
) {
  const client = requireSupabase()
  const { data, error } = await client.rpc(
    'tring_criar_convite_usuario_aluno',
    {
      p_aluno_id: studentId,
      p_redefinir: reset,
    },
  )
  if (error) throw new Error(error.message)
  if (typeof data !== 'string' || !TOKEN_PATTERN.test(data)) {
    throw new Error('O banco não retornou um convite válido.')
  }
  const link = new URL('/', window.location.origin)
  link.searchParams.set('acesso', data)
  if (reset) link.searchParams.set('redefinir', '1')
  return link.toString()
}

type ActivateResponse = { ok?: boolean; error?: string; username?: string }

export async function activateUsernameInvitation(
  invite: UsernameInvitation,
  password: string,
  username?: string,
): Promise<string | null> {
  const client = requireSupabase()
  const { data, error } = await client.functions.invoke<ActivateResponse>(
    'tring-student-access',
    {
      body: {
        action: invite.reset ? 'reset' : 'activate',
        token: invite.token,
        password,
        ...(!invite.reset ? { username } : {}),
      },
    },
  )
  if (error || !data?.ok) {
    let details = data?.error
    if (
      !details &&
      error &&
      'context' in error &&
      error.context instanceof Response
    ) {
      try {
        const response: unknown = await error.context.json()
        if (
          typeof response === 'object' &&
          response &&
          'error' in response &&
          typeof response.error === 'string'
        ) {
          details = response.error
        }
      } catch {
        // Respostas de rede podem nao conter JSON.
      }
    }
    throw new Error(
      details ||
        'Não foi possível ativar. Confira se a função Edge está publicada no Supabase.',
    )
  }
  return data.username ?? null
}

export function usernameToEmail(username: string) {
  const cleaned = username.trim().toLowerCase()
  if (!USERNAME_PATTERN.test(cleaned) || cleaned.includes('..')) return null
  return `${cleaned}@${USERNAME_DOMAIN}`
}
