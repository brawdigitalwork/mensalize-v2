import { requireSupabase } from '../../lib/supabase'

export type Teacher = {
  id: string
  name: string
  phone: string
  email: string
  active: boolean
  hasAccess: boolean
  classIds: string[]
}

export type TeacherInput = {
  name: string
  phone: string
  email: string
  active: boolean
  classIds: string[]
}

type TeacherRow = {
  id: string
  nome: string
  whatsapp: string | null
  email: string | null
  ativo: boolean
  auth_user_id: string | null
}

type LinkRow = {
  professor_id: string
  turma_id: string
  ativo: boolean
}

export async function loadTeachers(academyId: string): Promise<Teacher[]> {
  const db = requireSupabase()
  const [teachersResult, linksResult] = await Promise.all([
    db
      .from('professores')
      .select('id,nome,whatsapp,email,ativo,auth_user_id')
      .eq('academia_id', academyId)
      .order('nome'),
    db
      .from('turma_professores')
      .select('professor_id,turma_id,ativo')
      .eq('academia_id', academyId),
  ])

  if (teachersResult.error) throw teachersResult.error
  if (linksResult.error) throw linksResult.error

  const links = (linksResult.data ?? []) as LinkRow[]
  return ((teachersResult.data ?? []) as TeacherRow[]).map((teacher) => ({
    id: teacher.id,
    name: teacher.nome,
    phone: teacher.whatsapp ?? '',
    email: teacher.email ?? '',
    active: teacher.ativo,
    hasAccess: Boolean(teacher.auth_user_id),
    classIds: links
      .filter((link) => link.professor_id === teacher.id && link.ativo)
      .map((link) => link.turma_id),
  }))
}

export async function saveTeacher(
  academyId: string,
  input: TeacherInput,
  existing?: Teacher,
): Promise<void> {
  const db = requireSupabase()
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  if (name.length < 2) throw new Error('Informe o nome do professor.')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Informe um e-mail válido.')
  }
  if (existing?.hasAccess && existing.email !== email) {
    throw new Error(
      'O e-mail de uma conta já ativada não pode ser alterado aqui.',
    )
  }

  const fields = {
    nome: name,
    whatsapp: input.phone.replace(/\D/g, '') || null,
    email: email || null,
    ativo: input.active,
  }

  const result = existing
    ? await db
        .from('professores')
        .update(fields)
        .eq('academia_id', academyId)
        .eq('id', existing.id)
        .select('id,auth_user_id')
        .single()
    : await db
        .from('professores')
        .insert({ ...fields, academia_id: academyId })
        .select('id,auth_user_id')
        .single()

  if (result.error) throw result.error
  const teacherId = result.data.id as string

  // Não apaga vínculos: preserva histórico das turmas.
  const linksResult = await db
    .from('turma_professores')
    .select('turma_id,ativo')
    .eq('academia_id', academyId)
    .eq('professor_id', teacherId)
  if (linksResult.error) throw linksResult.error

  const currentLinks = (linksResult.data ?? []) as {
    turma_id: string
    ativo: boolean
  }[]
  const requested = new Set(input.classIds)
  const disabledIds = currentLinks
    .filter((link) => link.ativo && !requested.has(link.turma_id))
    .map((link) => link.turma_id)

  if (disabledIds.length) {
    const { error } = await db
      .from('turma_professores')
      .update({ ativo: false })
      .eq('academia_id', academyId)
      .eq('professor_id', teacherId)
      .in('turma_id', disabledIds)
    if (error) throw error
  }

  if (requested.size) {
    const { error } = await db.from('turma_professores').upsert(
      [...requested].map((classId) => ({
        academia_id: academyId,
        turma_id: classId,
        professor_id: teacherId,
        ativo: true,
      })),
      { onConflict: 'turma_id,professor_id' },
    )
    if (error) throw error
  }

  // Desativar um professor também bloqueia o login dele naquela academia.
  if (result.data.auth_user_id) {
    const { error } = await db
      .from('academia_membros')
      .update({ ativo: input.active })
      .eq('academia_id', academyId)
      .eq('user_id', result.data.auth_user_id)
      .eq('papel', 'professor')
    if (error) throw error
  }
}

export async function inviteTeacherByEmail(
  academyId: string,
  teacherId: string,
): Promise<void> {
  const db = requireSupabase()
  const { data, error } = await db.functions.invoke('tring-teacher-invite', {
    body: { academyId, teacherId },
  })
  if (error) {
    throw new Error(
      'Não foi possível enviar o acesso. Confira se a função tring-teacher-invite está publicada e o SMTP configurado.',
    )
  }
  if (!data?.ok)
    throw new Error(data?.error || 'Não foi possível enviar o convite.')
}
