import express from 'express'
import helmet from 'helmet'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { authenticate } from './auth.js'
import { pool } from './db.js'
import { session } from './routes/session.js'
import { catalog } from './routes/catalog.js'
import { bookings } from './routes/bookings.js'

const app = express()
const dist = fileURLToPath(new URL('../dist/', import.meta.url))

if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
app.use(helmet())
app.use(express.json({ limit: '24kb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.get('/api/saude', async (req, res) => {
  await pool.query('SELECT 1')
  res.json({ status: 'ok' })
})
app.use('/api/auth', session)
app.use('/api', authenticate, catalog, bookings)
app.use('/api', (req, res) => res.status(404).json({ message: 'Rota da API não encontrada.' }))

if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist))
  app.get('/{*pagina}', (req, res, next) => {
    if (!req.accepts('html') || req.path.startsWith('/assets/')) return next()
    res.sendFile(join(dist, 'index.html'))
  })
}

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  const conflicts = {
    ER_DUP_ENTRY: 'Já existe um registro com esses dados.',
    ER_ROW_IS_REFERENCED_2: 'Este registro tem agendamentos. Desative-o para preservar o histórico.',
    ER_NO_REFERENCED_ROW_2: 'Um vínculo selecionado deixou de existir. Atualize a página.',
    ER_LOCK_DEADLOCK: 'Outra alteração ocorreu ao mesmo tempo. Tente novamente.',
    ER_LOCK_WAIT_TIMEOUT: 'O registro está temporariamente ocupado. Tente novamente.',
  }
  if (conflicts[err.code]) return res.status(409).json({ message: conflicts[err.code] })
  if (err.status && err.status < 500) return res.status(err.status).json({
    message: err.type === 'entity.parse.failed' ? 'Os dados enviados são inválidos.' : err.message,
  })
  console.error(err.code || err.name)
  res.status(500).json({ message: 'Não foi possível completar a operação. Tente novamente.' })
})

export default app
