import { Router } from 'express'
import { requireRole } from '../auth.js'
import { pool, transaction } from '../db.js'
import { fail, integer, text } from '../validation.js'

export const catalog = Router()
const admin = requireRole('admin')

export async function listServices(onlyActive) {
  const [rows] = await pool.execute(
    `SELECT s.*, EXISTS (
      SELECT 1 FROM profissional_servicos ps JOIN profissionais p USING (id_profissional)
      WHERE ps.id_servico = s.id_servico AND p.ativo = TRUE
    ) AS disponivel FROM servicos s ${onlyActive ? 'WHERE s.ativo = TRUE' : ''} ORDER BY s.nome`,
  )
  return rows
}

catalog.get('/servicos', async (req, res) => {
  res.json(await listServices(req.user.perfil !== 'admin'))
})

catalog.get('/servicos/:id/profissionais', async (req, res) => {
  const id = integer(req.params.id, 'Serviço')
  const [rows] = await pool.execute(
    `SELECT p.id_profissional, p.nome, p.especialidade
      FROM profissional_servicos ps JOIN profissionais p USING (id_profissional)
      JOIN servicos s USING (id_servico)
      WHERE s.id_servico = ? AND p.ativo = TRUE AND s.ativo = TRUE ORDER BY p.nome`,
    [id],
  )
  res.json(rows)
})

catalog.get('/profissionais', admin, async (req, res) => {
  const [rows] = await pool.execute(`SELECT p.*, ps.id_servico FROM profissionais p
    LEFT JOIN profissional_servicos ps USING (id_profissional) ORDER BY p.nome, ps.id_servico`)
  const list = new Map()
  for (const { id_servico, ...row } of rows) {
    if (!list.has(row.id_profissional)) list.set(row.id_profissional, { ...row, servicos_ids: [] })
    if (id_servico) list.get(row.id_profissional).servicos_ids.push(id_servico)
  }
  res.json([...list.values()])
})

function active(body) {
  if (typeof body?.ativo !== 'boolean') fail(400, 'Informe se o registro está ativo.')
  return body.ativo
}

async function saveService(req, res) {
  const bag = req.body
  const nome = text(bag?.nome, 'Nome', 2, 100)
  const descricao = text(bag.descricao, 'Descrição', 3, 500)
  if (!['string', 'number'].includes(typeof bag.preco_base)
    || !/^\d{1,8}(\.\d{1,2})?$/.test(String(bag.preco_base))) {
    fail(400, 'Informe um preço válido, com até duas casas decimais.')
  }
  const values = [nome, descricao, bag.preco_base, integer(bag.duracao_estimada, 'Duração', 15, 480), active(bag)]
  if (req.method === 'POST') {
    const [result] = await pool.execute(
      'INSERT INTO servicos (nome, descricao, preco_base, duracao_estimada, ativo) VALUES (?, ?, ?, ?, ?)', values,
    )
    return res.status(201).json({ id: result.insertId })
  }
  const [result] = await pool.execute(
    'UPDATE servicos SET nome = ?, descricao = ?, preco_base = ?, duracao_estimada = ?, ativo = ? WHERE id_servico = ?',
    [...values, integer(req.params.id, 'Serviço')],
  )
  if (!result.affectedRows) fail(404, 'Serviço não encontrado.')
  res.sendStatus(204)
}

async function saveProfessional(req, res) {
  const bag = req.body
  const nome = text(bag?.nome, 'Nome', 2, 100)
  const telefone = text(bag.telefone, 'Telefone', 8, 30)
  if (!/^\+?[\d() .-]+$/.test(telefone) || telefone.replace(/\D/g, '').length < 8) {
    fail(400, 'Informe um telefone válido.')
  }
  const values = [nome, telefone, text(bag.especialidade, 'Especialidade', 2, 80), active(bag)]
  if (!Array.isArray(bag.servicos_ids) || bag.servicos_ids.length > 100) fail(400, 'Selecione serviços válidos.')
  const ids = [...new Set(bag.servicos_ids.map((id) => integer(id, 'Serviço')))]
  const editId = req.params.id ? integer(req.params.id, 'Profissional') : null
  const id = await transaction(async (db) => {
    let professionalId = editId
    if (editId) {
      const [updated] = await db.execute(
        'UPDATE profissionais SET nome = ?, telefone = ?, especialidade = ?, ativo = ? WHERE id_profissional = ?',
        [...values, editId],
      )
      if (!updated.affectedRows) fail(404, 'Profissional não encontrado.')
      await db.execute('DELETE FROM profissional_servicos WHERE id_profissional = ?', [editId])
    } else {
      const [created] = await db.execute(
        'INSERT INTO profissionais (nome, telefone, especialidade, ativo) VALUES (?, ?, ?, ?)', values,
      )
      professionalId = created.insertId
    }
    for (const serviceId of ids) {
      await db.execute('INSERT INTO profissional_servicos (id_profissional, id_servico) VALUES (?, ?)', [
        professionalId, serviceId,
      ])
    }
    return professionalId
  })
  if (editId) return res.sendStatus(204)
  res.status(201).json({ id })
}

// Os nomes das tabelas vêm das chamadas abaixo e nunca da requisição.
function remove(table, column) {
  return async (req, res) => {
    const [result] = await pool.execute(`DELETE FROM ${table} WHERE ${column} = ?`, [integer(req.params.id, 'Registro')])
    if (!result.affectedRows) fail(404, 'Registro não encontrado.')
    res.sendStatus(204)
  }
}

catalog.post('/servicos', admin, saveService)
catalog.put('/servicos/:id', admin, saveService)
catalog.delete('/servicos/:id', admin, remove('servicos', 'id_servico'))
catalog.post('/profissionais', admin, saveProfessional)
catalog.put('/profissionais/:id', admin, saveProfessional)
catalog.delete('/profissionais/:id', admin, remove('profissionais', 'id_profissional'))
