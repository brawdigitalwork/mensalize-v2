import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Users,
} from 'lucide-react'

import Button from '../../components/Button'
import Card from '../../components/Card'
import {
  formatClassTime,
  getProfessorNames,
  type AttendanceHubData,
  type AttendanceClass,
  type AttendanceSchedule,
  type TodayAttendanceClass,
} from './attendanceData'
import './ProfessorDashboard.css'

type ProfessorDashboardProps = {
  displayName: string
  data: AttendanceHubData
  onOpenAttendance: () => void
  onOpenClasses: () => void
  onStartCall: (academyClass: TodayAttendanceClass) => Promise<void>
}

function findNextScheduledClass(data: AttendanceHubData): {
  academyClass: AttendanceClass
  schedule: AttendanceSchedule
  dateLabel: string
} | null {
  if (!data.classes.length || !data.date) return null

  const baseDate = new Date(`${data.date}T12:00:00`)
  let nearest: {
    academyClass: AttendanceClass
    schedule: AttendanceSchedule
    offset: number
    minutes: number
  } | null = null

  for (const academyClass of data.classes) {
    for (const schedule of academyClass.schedules) {
      // Aulas de hoje são tratadas separadamente; nunca oferecemos
      // "Fazer chamada" para uma data futura.
      const offset = (schedule.dayOfWeek - data.weekday + 7) % 7 || 7
      const [hours, minutes] = schedule.startTime.split(':').map(Number)
      const totalMinutes = hours * 60 + minutes
      if (
        !nearest ||
        offset < nearest.offset ||
        (offset === nearest.offset && totalMinutes < nearest.minutes)
      ) {
        nearest = { academyClass, schedule, offset, minutes: totalMinutes }
      }
    }
  }

  if (!nearest) return null
  const nextDate = new Date(baseDate)
  nextDate.setDate(baseDate.getDate() + nearest.offset)

  return {
    academyClass: nearest.academyClass,
    schedule: nearest.schedule,
    dateLabel: new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(nextDate),
  }
}

function ProfessorDashboard({
  displayName,
  data,
  onOpenAttendance,
  onOpenClasses,
  onStartCall,
}: ProfessorDashboardProps) {
  const nextClass = data.todayClasses.find(
    (academyClass) => academyClass.call?.status !== 'finalizada',
  )
  const upcomingClass = findNextScheduledClass(data)
  const finishedCount = data.todayClasses.filter(
    (academyClass) => academyClass.call?.status === 'finalizada',
  ).length
  const studentsToday = data.todayClasses.reduce(
    (total, academyClass) => total + academyClass.studentCount,
    0,
  )

  return (
    <section className="professor-home">
      <header className="professor-home__header">
        <div>
          <span className="professor-home__eyebrow">Sua rotina</span>
          <h1>Olá, {displayName}</h1>
          <p>{data.dateLabel || 'Agenda de hoje'}</p>
        </div>

        <div className="professor-home__day-status">
          <CalendarDays aria-hidden="true" size={19} />
          <span>
            {data.todayClasses.length}{' '}
            {data.todayClasses.length === 1 ? 'aula' : 'aulas'} hoje
          </span>
        </div>
      </header>

      {nextClass ? (
        <Card className="professor-next-class">
          <div className="professor-next-class__label">
            <Clock3 aria-hidden="true" size={17} />
            <span>Próxima aula</span>
          </div>

          <div className="professor-next-class__main">
            <div className="professor-next-class__time">
              {formatClassTime(nextClass.todaySchedule.startTime)}
            </div>

            <div className="professor-next-class__identity">
              <h2>{nextClass.name}</h2>
              <span>{getProfessorNames(nextClass.professors)}</span>
              <small>
                <Users aria-hidden="true" size={15} />
                {nextClass.studentCount} alunos
              </small>
            </div>
          </div>

          <Button onClick={() => void onStartCall(nextClass)}>
            <ClipboardCheck aria-hidden="true" size={18} />
            {nextClass.call?.status === 'aberta'
              ? 'Continuar chamada'
              : 'Fazer chamada'}
          </Button>
        </Card>
      ) : upcomingClass ? (
        <Card className="professor-next-class">
          <div className="professor-next-class__label">
            <CalendarDays aria-hidden="true" size={17} />
            <span>Seu próximo treino</span>
          </div>
          <div className="professor-next-class__main">
            <div className="professor-next-class__time">
              {formatClassTime(upcomingClass.schedule.startTime)}
            </div>
            <div className="professor-next-class__identity">
              <h2>{upcomingClass.academyClass.name}</h2>
              <span>{upcomingClass.dateLabel}</span>
              <small>
                <Users aria-hidden="true" size={15} />
                {upcomingClass.academyClass.studentCount} alunos
              </small>
            </div>
          </div>
          <Button onClick={onOpenClasses}>
            <CalendarDays aria-hidden="true" size={18} />
            Ver turmas
          </Button>
        </Card>
      ) : (
        <Card className="professor-next-class professor-next-class--done">
          <div className="professor-next-class__done-icon">
            <CheckCircle2 aria-hidden="true" size={28} />
          </div>
          <div>
            <span className="professor-next-class__label">Agenda</span>
            <h2>
              {data.todayClasses.length
                ? 'Chamadas concluídas'
                : 'Sem aulas programadas'}
            </h2>
            <p>
              {data.todayClasses.length
                ? 'As presenças de hoje já estão registradas.'
                : 'Nenhuma turma com horário definido.'}
            </p>
          </div>
        </Card>
      )}

      {data.todayClasses.length > 0 && (
        <div className="professor-home__metrics">
          <article>
            <strong>{data.todayClasses.length}</strong>
            <span>Aulas hoje</span>
          </article>
          <article>
            <strong>{studentsToday}</strong>
            <span>Alunos esperados</span>
          </article>
          <article>
            <strong>{finishedCount}</strong>
            <span>Chamadas finalizadas</span>
          </article>
        </div>
      )}

      {data.todayClasses.length > 0 && (
        <section className="professor-home__schedule">
          <div className="professor-home__section-header">
            <div>
              <span>Hoje</span>
              <h2>Suas aulas</h2>
            </div>

            <button onClick={onOpenAttendance} type="button">
              Abrir agenda
              <ChevronRight aria-hidden="true" size={17} />
            </button>
          </div>

          <div className="professor-home__class-list">
            {data.todayClasses.length > 0 ? (
              data.todayClasses.map((academyClass) => {
                const finished = academyClass.call?.status === 'finalizada'

                return (
                  <button
                    className="professor-home__class"
                    key={academyClass.todaySchedule.id}
                    onClick={() => void onStartCall(academyClass)}
                    type="button"
                  >
                    <span className="professor-home__class-time">
                      {formatClassTime(academyClass.todaySchedule.startTime)}
                    </span>
                    <span className="professor-home__class-name">
                      <strong>{academyClass.name}</strong>
                      <small>{academyClass.studentCount} alunos</small>
                    </span>
                    <span
                      className={`professor-home__class-status ${finished ? 'is-finished' : ''}`}
                    >
                      {finished
                        ? `${academyClass.call?.presentCount ?? 0} presentes`
                        : academyClass.call?.status === 'aberta'
                          ? 'Em andamento'
                          : 'Fazer chamada'}
                    </span>
                    <ChevronRight aria-hidden="true" size={18} />
                  </button>
                )
              })
            ) : (
              <div className="professor-home__empty">
                Nenhuma aula na sua agenda de hoje.
              </div>
            )}
          </div>
        </section>
      )}
    </section>
  )
}

export default ProfessorDashboard
