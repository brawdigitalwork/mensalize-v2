import { requireSupabase } from '../../lib/supabase'
import { emptyAcademyCatalogs, type AcademyCatalogs } from './academyCatalogs'
import {
  createEmptyStudentHistory,
  formatStudentPhone,
  getStudentInitials,
  type Student,
} from './studentsData'

export type AcademySession = {
  academyId: string
  academyName: string
  role: string
}

type ModalityRow = {
  id: string
  nome: string
  ativo: boolean
}

type ClassRow = {
  id: string
  nome: string
  modalidade_id: string
  ativo: boolean
}

type GraduationRow = {
  id: string
  nome: string
  modalidade_id: string
  ordem: number
  categoria: 'geral' | 'infantil' | 'adulto_juvenil'
  max_grau: number
  ativo: boolean
}

type StudentRow = {
  id: string
  academia_id: string
  nome: string
  whatsapp: string | null
  situacao: 'ativo' | 'inativo'
  modalidade_id: string
  turma_id: string | null
  graduacao_id: string | null
  mensalidade_valor: number | string
  dia_vencimento: number
  grau: number
  created_at: string
  auth_user_id: string | null
}

function mapStudentRow(row: StudentRow): Student {
  return {
    id: row.id,
    name: row.nome,
    initials: getStudentInitials(row.nome),
    phone: row.whatsapp ? formatStudentPhone(row.whatsapp) : 'Não informado',
    classId: row.turma_id,
    graduationId: row.graduacao_id,
    modalityId: row.modalidade_id,
    grade: row.grau ?? 0,
    finance: 'Sem histórico',
    status: row.situacao === 'inativo' ? 'Inativo' : 'Ativo',
    attendance: '—',
    monthlyFee: Number(row.mensalidade_valor ?? 0),
    dueDay: row.dia_vencimento,
    createdAt: row.created_at,
    history: createEmptyStudentHistory(),
    hasPortalAccess: Boolean(row.auth_user_id),
  }
}

export async function loadAcademySession(
  userId: string,
): Promise<AcademySession> {
  const supabase = requireSupabase()

  const { data: membership, error: membershipError } = await supabase
    .from('academia_membros')
    .select('academia_id,papel')
    .eq('user_id', userId)
    .eq('ativo', true)
    .limit(1)
    .maybeSingle()

  if (membershipError) throw membershipError
  if (!membership) {
    throw new Error('Seu usuário ainda não está vinculado a uma academia.')
  }

  const { data: academy, error: academyError } = await supabase
    .from('academias')
    .select('id,nome')
    .eq('id', membership.academia_id)
    .single()

  if (academyError) throw academyError

  return {
    academyId: academy.id,
    academyName: academy.nome,
    role: membership.papel,
  }
}

export async function loadAcademyCatalogs(
  academyId: string,
): Promise<AcademyCatalogs> {
  const supabase = requireSupabase()

  const [modalitiesResult, classesResult, graduationsResult] =
    await Promise.all([
      supabase
        .from('modalidades')
        .select('id,nome,ativo')
        .eq('academia_id', academyId)
        .eq('ativo', true)
        .order('nome'),
      supabase
        .from('turmas')
        .select('id,nome,modalidade_id,ativo')
        .eq('academia_id', academyId)
        .eq('ativo', true)
        .order('nome'),
      supabase
        .from('graduacoes')
        .select('id,nome,modalidade_id,ordem,categoria,max_grau,ativo')
        .eq('academia_id', academyId)
        .eq('ativo', true)
        .order('ordem'),
    ])

  if (modalitiesResult.error) throw modalitiesResult.error
  if (classesResult.error) throw classesResult.error
  if (graduationsResult.error) throw graduationsResult.error

  return {
    modalities: ((modalitiesResult.data ?? []) as ModalityRow[]).map(
      (item) => ({
        id: item.id,
        name: item.nome,
        active: item.ativo,
      }),
    ),
    classes: ((classesResult.data ?? []) as ClassRow[]).map((item) => ({
      id: item.id,
      name: item.nome,
      modalityId: item.modalidade_id,
      active: item.ativo,
    })),
    graduations: ((graduationsResult.data ?? []) as GraduationRow[]).map(
      (item) => ({
        id: item.id,
        name: item.nome,
        modalityId: item.modalidade_id,
        order: item.ordem,
        category: item.categoria,
        maxGrade: Number(item.max_grau ?? 4),
        active: item.ativo,
      }),
    ),
  }
}

const studentSelect =
  'id,academia_id,nome,whatsapp,situacao,modalidade_id,turma_id,graduacao_id,mensalidade_valor,dia_vencimento,grau,created_at,auth_user_id'

export async function loadStudents(academyId: string): Promise<Student[]> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('alunos')
    .select(studentSelect)
    .eq('academia_id', academyId)
    .order('nome')

  if (error) throw error

  return ((data ?? []) as StudentRow[]).map(mapStudentRow)
}

export async function createStudent(
  academyId: string,
  student: Omit<Student, 'id' | 'createdAt'>,
): Promise<Student> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('alunos')
    .insert({
      academia_id: academyId,
      nome: student.name.trim(),
      whatsapp: student.phone.replace(/\D/g, ''),
      situacao: student.status === 'Inativo' ? 'inativo' : 'ativo',
      modalidade_id: student.modalityId,
      turma_id: student.classId,
      graduacao_id: student.graduationId,
      mensalidade_valor: student.monthlyFee,
      dia_vencimento: student.dueDay,
      grau: student.grade,
    })
    .select(studentSelect)
    .single()

  if (error) throw error

  return mapStudentRow(data as StudentRow)
}

export async function updateStudent(
  academyId: string,
  student: Student,
): Promise<Student> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('alunos')
    .update({
      nome: student.name.trim(),
      whatsapp: student.phone.replace(/\D/g, ''),
      situacao: student.status === 'Inativo' ? 'inativo' : 'ativo',
      modalidade_id: student.modalityId,
      turma_id: student.classId,
      graduacao_id: student.graduationId,
      grau: student.grade,
    })
    .eq('academia_id', academyId)
    .eq('id', student.id)
    .select(studentSelect)
    .single()

  if (error) throw error

  return mapStudentRow(data as StudentRow)
}

export function emptyCatalogs() {
  return emptyAcademyCatalogs
}
