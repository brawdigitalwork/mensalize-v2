export type AcademyModality = {
  id: string
  name: string
  active: boolean
}

export type AcademyClass = {
  id: string
  name: string
  modalityId: string
  active: boolean
}

export type AcademyGraduation = {
  id: string
  name: string
  modalityId: string
  order: number
  category: 'geral' | 'infantil' | 'adulto_juvenil'
  maxGrade: number
  active: boolean
}

export type AcademyCatalogs = {
  modalities: AcademyModality[]
  classes: AcademyClass[]
  graduations: AcademyGraduation[]
}

export const emptyAcademyCatalogs: AcademyCatalogs = {
  modalities: [],
  classes: [],
  graduations: [],
}

export function getModalityName(catalogs: AcademyCatalogs, modalityId: string) {
  return (
    catalogs.modalities.find((modality) => modality.id === modalityId)?.name ??
    'Modalidade não encontrada'
  )
}

export function getClassName(
  catalogs: AcademyCatalogs,
  classId: string | null,
) {
  if (!classId) return 'Sem turma'

  return (
    catalogs.classes.find((academyClass) => academyClass.id === classId)
      ?.name ?? 'Turma não encontrada'
  )
}

export function getGraduationName(
  catalogs: AcademyCatalogs,
  graduationId: string | null,
) {
  if (!graduationId) return 'Sem graduação'

  return (
    catalogs.graduations.find((graduation) => graduation.id === graduationId)
      ?.name ?? 'Graduação não encontrada'
  )
}

export function getNextGraduationName(
  catalogs: AcademyCatalogs,
  modalityId: string,
  graduationId: string | null,
) {
  const currentGraduation = catalogs.graduations.find(
    (graduation) => graduation.id === graduationId,
  )

  if (!currentGraduation) return 'Próxima graduação'

  const nextGraduation = catalogs.graduations
    .filter(
      (graduation) => graduation.modalityId === modalityId && graduation.active,
    )
    .sort((a, b) => a.order - b.order)
    .find((graduation) => graduation.order > currentGraduation.order)

  return nextGraduation?.name ?? 'Graduação máxima'
}
