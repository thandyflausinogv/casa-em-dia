import { Router } from 'express'
import { requireRole } from '../auth.js'
import { pool, transaction } from '../db.js'
import { bookingTime, fail, integer, localDateTime, text } from '../validation.js'

export const bookings = Router()
const customer = requireRole('usuario')

bookings.get('/agendamentos', async (req, res) => {
  const admin = req.user.perfil === 'admin'
  const [rows] = await pool.execute(
    `SELECT a.*, p.nome AS profissional, s.nome AS servico, f.nome AS solicitante,
      v.id_avaliacao, v.nota, v.comentario
    FROM agendamentos a JOIN profissionais p USING (id_profissional)
    JOIN servicos s USING (id_servico) JOIN perfis f ON a.user_id = f.user_id
    LEFT JOIN avaliacoes v USING (id_agendamento)
    ${admin ? '' : 'WHERE a.user_id = ?'}
    ORDER BY a.data_agendamento DESC, a.horario DESC, a.id_agendamento DESC`,
    admin ? [] : [req.user.user_id],
  )
  res.json(rows)
})

bookings.post('/agendamentos', customer, async (req, res) => {
  const body = req.body
  const serviceId = integer(body?.id_servico, 'Serviço')
  const professionalId = integer(body.id_profissional, 'Profissional')
  const date = body.data_agendamento
  const hour = bookingTime(date, body.horario)
  const id = await transaction(async (db) => {
    // O bloqueio do profissional serializa pedidos concorrentes para sua agenda.
    const [professionals] = await db.execute(
      'SELECT ativo FROM profissionais WHERE id_profissional = ? FOR UPDATE', [professionalId],
    )
    if (!professionals[0]?.ativo) fail(409, 'Este profissional não está ativo.')
    const [services] = await db.execute(
      `SELECT s.duracao_estimada FROM servicos s JOIN profissional_servicos ps USING (id_servico)
       WHERE s.id_servico = ? AND ps.id_profissional = ? AND s.ativo = TRUE FOR UPDATE`,
      [serviceId, professionalId],
    )
    if (!services.length) fail(409, 'Este profissional não está disponível para o serviço selecionado.')
    const duration = services[0].duracao_estimada
    const [hours, minutes] = hour.split(':').map(Number)
    const start = hours * 60 + minutes
    if (start + duration > 18 * 60) fail(400, 'O atendimento deve terminar até as 18h.')
    const [conflicts] = await db.execute(
      `SELECT id_agendamento FROM agendamentos
       WHERE id_profissional = ? AND data_agendamento = ? AND status <> 'cancelado'
       AND TIME_TO_SEC(horario) < ? AND TIME_TO_SEC(horario) + duracao_minutos * 60 > ?
       LIMIT 1 FOR UPDATE`,
      [professionalId, date, (start + duration) * 60, start * 60],
    )
    if (conflicts.length) fail(409, 'Este profissional já tem um atendimento nesse período.')
    const [created] = await db.execute(
      `INSERT INTO agendamentos (id_profissional, id_servico, user_id, data_agendamento, horario, duracao_minutos)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [professionalId, serviceId, req.user.user_id, date, hour, duration],
    )
    return created.insertId
  })
  res.status(201).json({ id })
})

bookings.patch('/agendamentos/:id/status', async (req, res) => {
  const id = integer(req.params.id, 'Agendamento')
  const status = req.body?.status
  await transaction(async (db) => {
    const [rows] = await db.execute(
      `SELECT *, DATE_FORMAT(TIMESTAMPADD(MINUTE, duracao_minutos,
       TIMESTAMP(data_agendamento, horario)), '%Y-%m-%d %H:%i:%s') AS fim
       FROM agendamentos WHERE id_agendamento = ? FOR UPDATE`,
      [id],
    )
    const row = rows[0]
    const admin = req.user.perfil === 'admin'
    if (!row || (!admin && row.user_id !== req.user.user_id)) fail(404, 'Agendamento não encontrado.')
    const now = localDateTime()
    const transitions = {
      pendente: ['confirmado', 'cancelado'],
      confirmado: ['concluido', 'cancelado'],
    }
    if (!transitions[row.status]?.includes(status)) fail(409, 'Esta mudança de status não está disponível.')
    if (!admin && (status !== 'cancelado' || now >= `${row.data_agendamento} ${row.horario}`)) {
      fail(403, 'Você pode cancelar apenas seus atendimentos antes do início.')
    }
    if (status === 'concluido' && now < row.fim) {
      fail(409, 'Aguarde o horário previsto para o fim do atendimento.')
    }
    await db.execute('UPDATE agendamentos SET status = ? WHERE id_agendamento = ?', [status, id])
  })
  res.sendStatus(204)
})

async function ownCompleted(req) {
  const id = integer(req.params.id, 'Agendamento')
  const [rows] = await pool.execute('SELECT status FROM agendamentos WHERE id_agendamento = ? AND user_id = ?', [
    id, req.user.user_id,
  ])
  if (!rows.length) fail(404, 'Agendamento não encontrado.')
  if (rows[0].status !== 'concluido') fail(409, 'A avaliação fica disponível após a conclusão.')
  return id
}

function reviewValues(body) {
  return [integer(body?.nota, 'Nota', 1, 5), text(body?.comentario ?? '', 'Comentário', 0, 500)]
}

bookings.post('/agendamentos/:id/avaliacao', customer, async (req, res) => {
  const id = await ownCompleted(req)
  const [nota, comentario] = reviewValues(req.body)
  const [created] = await pool.execute(
    'INSERT INTO avaliacoes (id_agendamento, user_id, nota, comentario) VALUES (?, ?, ?, ?)',
    [id, req.user.user_id, nota, comentario],
  )
  res.status(201).json({ id: created.insertId })
})

bookings.put('/agendamentos/:id/avaliacao', customer, async (req, res) => {
  const id = await ownCompleted(req)
  const [result] = await pool.execute(
    'UPDATE avaliacoes SET nota = ?, comentario = ? WHERE id_agendamento = ? AND user_id = ?',
    [...reviewValues(req.body), id, req.user.user_id],
  )
  if (!result.affectedRows) fail(404, 'Avaliação não encontrada.')
  res.sendStatus(204)
})

bookings.delete('/agendamentos/:id/avaliacao', customer, async (req, res) => {
  const id = await ownCompleted(req)
  const [result] = await pool.execute('DELETE FROM avaliacoes WHERE id_agendamento = ? AND user_id = ?', [
    id, req.user.user_id,
  ])
  if (!result.affectedRows) fail(404, 'Avaliação não encontrada.')
  res.sendStatus(204)
})
