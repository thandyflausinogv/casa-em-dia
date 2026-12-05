import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { authenticate, signToken } from '../auth.js'
import { pool, transaction } from '../db.js'
import { fail, text } from '../validation.js'

export const session = Router()
const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' },
})
const dummyHash = bcrypt.hashSync('senha-ficticia-de-verificacao', 12)

function credentials(body) {
  const email = text(body?.email, 'E-mail', 5, 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Informe um e-mail válido.')
  const password = body?.senha
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    fail(400, 'A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.')
  }
  return { email, password }
}

session.post('/cadastro', limit, async (req, res) => {
  const { email, password } = credentials(req.body)
  const nome = text(req.body.nome, 'Nome', 2, 100)
  const hash = await bcrypt.hash(password, 12)
  const id = await transaction(async (db) => {
    const [result] = await db.execute('INSERT INTO usuarios (email, senha_hash) VALUES (?, ?)', [email, hash])
    await db.execute('INSERT INTO perfis (user_id, nome) VALUES (?, ?)', [result.insertId, nome])
    return result.insertId
  })
  res.status(201).json({ token: signToken(id) })
})

session.post('/login', limit, async (req, res) => {
  const { email, password } = credentials(req.body)
  const [rows] = await pool.execute('SELECT id, senha_hash FROM usuarios WHERE email = ?', [email])
  const user = rows[0]
  const matches = await bcrypt.compare(password, user?.senha_hash || dummyHash)
  if (!user || !matches) fail(401, 'E-mail ou senha incorretos.')
  res.json({ token: signToken(user.id) })
})

session.get('/me', authenticate, (req, res) => res.json(req.user))
