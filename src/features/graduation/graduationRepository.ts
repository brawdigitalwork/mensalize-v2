import { requireSupabase } from '../../lib/supabase'
import type {
  GraduationHistoryEntry,
  GraduationUpdateInput,
  GraduationUpdateResult,
} from './graduationData'

type GraduationHistoryRow = {
  id: string
  aluno_id: string
  graduacao_anterior_id: string | null
  grau_anterior: number
  graduacao_id: string
  grau: number
  data_evento: string
  observacao: string | null
  created_at: string
}

type GraduationRpcRow = {
  aluno_id: string
  graduacao_id: string
  grau: number
}

function mapHistoryRow(row: GraduationHistoryRow): GraduationHistoryEntry {
  return {
    id: row.id,
    studentId: row.aluno_id,
    previousGraduationId: row.graduacao_anterior_id,
    previousGrade: row.grau_anterior,
    graduationId: row.graduacao_id,
    grade: row.grau,
    eventDate: row.data_evento,
    note: row.observacao,
    createdAt: row.created_at,
  }
}

export async function loadGraduationHistory(
  academyId: string,
): Promise<GraduationHistoryEntry[]> {
  const supabase = requireSupabase()
  const { data, error } = await supabase
    .from('graduacao_historico')
    .select(
      'id,aluno_id,graduacao_anterior_id,grau_anterior,graduacao_id,grau,data_evento,observacao,created_at',
    )
    .eq('academia_id', academyId)
    .order('data_evento', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(300)

  if (error) throw error

  return ((data ?? []) as GraduationHistoryRow[]).map(mapHistoryRow)
}

export async function registerGraduationEvolution(
  input: GraduationUpdateInput,
): Promise<GraduationUpdateResult> {
  const supabase = requireSupabase()
  const { data, error } = await supabase.rpc('registrar_evolucao_graduacao', {
    p_aluno_id: input.studentId,
    p_graduacao_id: input.graduationId,
    p_grau: input.grade,
    p_data: input.eventDate,
    p_observacao: input.note.trim() || null,
  })

  if (error) throw error

  const row = Array.isArray(data)
    ? (data[0] as GraduationRpcRow | undefined)
    : (data as GraduationRpcRow | null)

  if (!row) {
    throw new Error('A evolução foi salva, mas o retorno não foi encontrado.')
  }

  return {
    studentId: row.aluno_id,
    graduationId: row.graduacao_id,
    grade: Number(row.grau),
  }
}
