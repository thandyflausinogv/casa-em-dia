import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { bookingTime, integer, localDateTime } from '../server/validation.js'

test('valida data, horário e identificador', () => {
  assert.throws(() => bookingTime('2090-02-31', '08:00'), /data válida/)
  assert.throws(() => bookingTime('2090-03-10', '08:15'), /horário/)
  assert.throws(() => bookingTime('2000-01-01', '08:00'), /futuro/)
  assert.equal(bookingTime('2090-03-10', '08:30'), '08:30')
  assert.throws(() => integer(true, 'Serviço'), /inválido/)
})

test('API e MySQL aplicam papéis, propriedade e transições', {
  skip: process.env.TEST_INTEGRACAO !== '1' && 'Use um banco descartável com schema e seed.',
}, async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  const { default: app } = await import('../server/app.js')
  const { pool } = await import('../server/db.js')
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve))
    await pool.end()
  })
  const endpoint = `http://127.0.0.1:${server.address().port}/api`

  async function call(path, { token, method = 'GET', body, status = 200 } = {}) {
    const response = await fetch(endpoint + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    })
    const data = response.status === 204 ? null : await response.json()
    assert.equal(response.status, status, `${method} ${path}: ${JSON.stringify(data)}`)
    return data
  }

  const suffix = randomBytes(5).toString('hex')
  const password = randomBytes(18).toString('hex')
  async function create(name) {
    return call('/auth/cadastro', {
      method: 'POST', status: 201,
      body: { nome: name, email: `${name.toLowerCase()}-${suffix}@example.com`, senha: password, perfil: 'admin' },
    })
  }
  await call('/saude')
  await call('/agendamentos', { status: 401 })
  const { token } = await create('Cliente')
  const { token: other } = await create('Outro')
  const { token: admin } = await create('Gestor')
  const profile = await call('/auth/me', { token })
  assert.equal(profile.perfil, 'usuario')
  const manager = await call('/auth/me', { token: admin })
  await pool.execute("UPDATE perfis SET perfil = 'admin' WHERE user_id = ?", [manager.user_id])
  await call('/auth/login', {
    method: 'POST', body: { email: manager.email, senha: password },
  })
  await call('/profissionais', { token, status: 403 })
  await call('/servicos', { token, method: 'POST', body: {}, status: 403 })
  const service = {
    nome: 'Serviço de teste ' + suffix, descricao: 'Serviço temporário', preco_base: '85.90',
    duracao_estimada: 60, ativo: true,
  }
  const { id: newService } = await call('/servicos', { token: admin, method: 'POST', body: service, status: 201 })
  const professional = {
    nome: 'Profissional de teste', especialidade: 'Montagem', telefone: '33988887777',
    ativo: true, servicos_ids: [newService],
  }
  const { id: newProfessional } = await call('/profissionais', {
    token: admin, method: 'POST', body: professional, status: 201,
  })
  await call(`/profissionais/${newProfessional}`, {
    token: admin, method: 'PUT', body: { ...professional, especialidade: 'Manutenção' }, status: 204,
  })
  await call(`/servicos/${newService}`, {
    token: admin, method: 'PUT', body: { ...service, preco_base: '90.00' }, status: 204,
  })
  const links = await call(`/servicos/${newService}/profissionais`, { token })
  assert.equal(links[0].especialidade, 'Manutenção')
  const data = {
    id_profissional: newProfessional, id_servico: newService, data_agendamento: '2090-03-10', horario: '09:00',
  }
  await call('/agendamentos', { token: admin, method: 'POST', body: data, status: 403 })
  const { id } = await call('/agendamentos', {
    token, method: 'POST', body: { ...data, user_id: manager.user_id, status: 'concluido' }, status: 201,
  })
  assert.equal((await call('/agendamentos', { token }))[0].status, 'pendente')
  assert.deepEqual(await call('/agendamentos', { token: other }), [])
  await call(`/agendamentos/${id}/status`, {
    token: other, method: 'PATCH', body: { status: 'cancelado' }, status: 404,
  })
  await call(`/agendamentos/${id}/status`, {
    token, method: 'PATCH', body: { status: 'confirmado' }, status: 403,
  })
  await call('/agendamentos', {
    token: other, method: 'POST', body: { ...data, horario: '09:30' }, status: 409,
  })
  const race = await Promise.all([token, other].map((accessToken) => fetch(endpoint + '/agendamentos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ ...data, horario: '11:00' }),
  })))
  assert.deepEqual(race.map((response) => response.status).sort(), [201, 409])
  const reviewPath = `/agendamentos/${id}/avaliacao`
  await call(reviewPath, { token, method: 'POST', body: { nota: 5 }, status: 409 })
  await call(`/agendamentos/${id}/status`, {
    token: admin, method: 'PATCH', body: { status: 'confirmado' }, status: 204,
  })
  await call(`/agendamentos/${id}/status`, {
    token: admin, method: 'PATCH', body: { status: 'concluido' }, status: 409,
  })
  const today = localDateTime().slice(0, 10)
  await pool.execute('UPDATE agendamentos SET data_agendamento = DATE_SUB(?, INTERVAL 1 DAY) WHERE id_agendamento = ?',
    [today, id])
  await call(`/agendamentos/${id}/status`, {
    token: admin, method: 'PATCH', body: { status: 'concluido' }, status: 204,
  })
  await call(reviewPath, { token, method: 'POST', body: { nota: 5 }, status: 201 })
  await call(reviewPath, { token, method: 'POST', body: { nota: 5 }, status: 409 })
  await call(reviewPath, { token: other, method: 'PUT', body: { nota: 2 }, status: 404 })
  await call(reviewPath, { token, method: 'PUT', body: { nota: 4, comentario: 'Atendimento pontual' }, status: 204 })
  assert.ok((await call('/agendamentos', { token: admin })).some((booking) =>
    booking.id_agendamento === id && booking.nota === 4,
  ))
  await call(reviewPath, { token, method: 'DELETE', status: 204 })
  await call(`/servicos/${newService}`, { token: admin, method: 'DELETE', status: 409 })
  const { id: unused } = await call('/servicos', {
    token: admin, method: 'POST', body: { ...service, nome: 'Exclusão ' + suffix }, status: 201,
  })
  await call(`/servicos/${unused}`, { token: admin, method: 'DELETE', status: 204 })
})
