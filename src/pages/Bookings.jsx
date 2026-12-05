import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Clock, Star, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth, useRemote } from '../lib/auth'
import { bookingEnd, formatDate, localNow, statusLabels } from '../lib/format'
import { Empty, Notice, PageHeading, QueryState } from '../components/ui'

function ReviewForm({ booking, cancel, save, busy }) {
  const [note, setNote] = useState(booking.nota || 5)
  const [comment, setComment] = useState(booking.comentario || '')
  return <form className="review-form form-stack" onSubmit={(event) => {
    event.preventDefault()
    save({ nota: note, comentario: comment })
  }}>
    <label>Nota<select value={note} onChange={(event) => setNote(Number(event.target.value))}>
      {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} de 5</option>)}
    </select></label>
    <label>Comentário (opcional)<textarea rows={3} maxLength={500} value={comment}
      onChange={(event) => setComment(event.target.value)} /></label>
    <div className="actions"><button className="button primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar avaliação'}</button>
      <button type="button" className="button outline" onClick={cancel} disabled={busy}>Voltar</button></div>
  </form>
}

function BookingCard({ booking, admin, onSuccess }) {
  const [editing, setEditing] = useState(false)
  const { token } = useAuth()
  const client = useQueryClient()
  const path = `/agendamentos/${booking.id_agendamento}`
  const action = useMutation({
    mutationFn: ({ endpoint, method, body }) => api(path + endpoint, { method, body, token }),
    onSuccess: async (_, command) => {
      setEditing(false)
      onSuccess(command.message)
      await client.invalidateQueries({ queryKey: ['agendamentos'] })
    },
  })
  const pending = action.isPending
  const completed = booking.status === 'concluido'
  const inProgress = ['confirmado', 'pendente'].includes(booking.status)
  const now = localNow()

  function update(status) {
    if (status === 'cancelado' && !window.confirm('Cancelar este agendamento?')) return
    action.mutate({ endpoint: '/status', method: 'PATCH', body: { status }, message: 'Status atualizado com sucesso.' })
  }

  function review(method, body) {
    if (method === 'DELETE' && !window.confirm('Excluir sua avaliação?')) return
    action.mutate({
      endpoint: '/avaliacao', method, body,
      message: method === 'DELETE' ? 'Avaliação excluída.' : 'Avaliação salva com sucesso.',
    })
  }

  return <article className="booking-card">
    <header><div><h2>{booking.servico}</h2><p>Profissional · {booking.profissional}</p></div>
      <span className={`status ${booking.status}`}>{statusLabels[booking.status]}</span></header>
    <div className="booking-meta">
      <span><CalendarDays size={17} />{formatDate(booking.data_agendamento)}</span>
      <span><Clock size={17} />{booking.horario.slice(0, 5)} · {booking.duracao_minutos} min</span>
      {admin && <span><UserRound size={17} />{booking.solicitante}</span>}
    </div>
    {booking.id_avaliacao && !editing && <div className="review-summary">
      <strong><Star size={16} /> {booking.nota} de 5</strong>{booking.comentario && <p>{booking.comentario}</p>}
    </div>}
    {action.isError && <Notice type="error">{action.error.message}</Notice>}
    {editing ? <ReviewForm booking={booking} cancel={() => { setEditing(false); action.reset() }}
      save={(body) => review(booking.id_avaliacao ? 'PUT' : 'POST', body)} busy={pending} /> : <div className="actions">
      {admin && booking.status === 'pendente' && <button className="button primary" disabled={pending}
        onClick={() => update('confirmado')}>{pending ? 'Aguarde…' : 'Confirmar'}</button>}
      {admin && booking.status === 'confirmado' && now >= bookingEnd(booking)
        && <button className="button primary" disabled={pending} onClick={() => update('concluido')}>
          {pending ? 'Aguarde…' : 'Concluir'}</button>}
      {inProgress && (admin || now < `${booking.data_agendamento} ${booking.horario}`)
        && <button className="button danger" disabled={pending} onClick={() => update('cancelado')}>
          {pending ? 'Aguarde…' : 'Cancelar agendamento'}</button>}
      {!admin && completed && <button className="button outline" disabled={pending}
        onClick={() => { action.reset(); setEditing(true) }}>{booking.id_avaliacao ? 'Editar avaliação' : 'Avaliar atendimento'}</button>}
      {!admin && booking.id_avaliacao && <button className="button danger" disabled={pending}
        onClick={() => review('DELETE')}>{pending ? 'Aguarde…' : 'Excluir avaliação'}</button>}
    </div>}
  </article>
}

export function Bookings({ admin = false }) {
  const location = useLocation()
  const [message, setMessage] = useState(location.state?.message || '')
  const [status, setStatus] = useState('')
  const query = useRemote(['agendamentos'], '/agendamentos')
  return <>
    <PageHeading eyebrow={admin ? 'Administração' : 'Área do cliente'}
      title={admin ? 'Agenda de atendimentos' : 'Meus agendamentos'}
      description={admin ? 'Acompanhe as solicitações e atualize o status dos atendimentos.' : 'Acompanhe seus pedidos e avalie os serviços concluídos.'}
      action={admin ? null : <Link className="button primary" to="/servicos">Agendar serviço</Link>} />
    {message && <Notice type="success">{message}</Notice>}
    <div className="filters"><label>Filtrar por status<select value={status} onChange={(event) => setStatus(event.target.value)}>
      <option value="">Todos os status</option>
      {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label></div>
    <QueryState query={query}>{(items) => {
      const list = items.filter((item) => !status || item.status === status)
      return list.length ? <div className="booking-list">{list.map((booking) =>
        <BookingCard key={booking.id_agendamento} booking={booking} admin={admin} onSuccess={setMessage} />)}</div>
        : <Empty icon={CalendarDays} title="Nenhum agendamento encontrado">
          <p>{status ? 'Escolha outro status para ampliar a busca.' : 'Os atendimentos aparecerão aqui assim que forem solicitados.'}</p>
        </Empty>
    }}</QueryState>
  </>
}
