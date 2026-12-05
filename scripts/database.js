import 'dotenv/config'
import mysql from 'mysql2/promise'
import { readFile } from 'node:fs/promises'

const task = process.argv[2]
const files = { schema: 'schema.sql', seed: 'seed.sql', demo: 'demo.sql' }
if (!Object.hasOwn(files, task)) throw new Error('Escolha schema, seed ou demo.')

const db = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'casa_em_dia',
  charset: 'utf8mb4',
  ...(process.env.DB_SSL_CA_BASE64 && {
    ssl: { ca: Buffer.from(process.env.DB_SSL_CA_BASE64, 'base64'), rejectUnauthorized: true },
  }),
  multipleStatements: true,
})
try {
  if (task === 'demo') {
    const email = process.argv[3]?.trim().toLowerCase()
    if (!email) throw new Error('Informe o e-mail de uma conta comum de teste.')
    const [rows] = await db.execute(
      "SELECT u.id FROM usuarios u JOIN perfis p ON p.user_id = u.id WHERE u.email = ? AND p.perfil = 'usuario'",
      [email],
    )
    if (!rows.length) throw new Error('Crie a conta comum de teste pela aplicação primeiro.')
    await db.execute('SET @demo_user = ?', [rows[0].id])
  }
  await db.query(await readFile(new URL(`../database/${files[task]}`, import.meta.url), 'utf8'))
  console.log(`Banco atualizado: ${task}.`)
} finally {
  await db.end()
}
