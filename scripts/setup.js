import { randomBytes } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { escapeId } from 'mysql2'
import mysql from 'mysql2/promise'
import { parse } from 'dotenv'

const envPath = new URL('../.env', import.meta.url)

async function readSettings() {
  try {
    return await readFile(envPath, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return null
  }
}

async function askCredentials() {
  if (!process.stdin.isTTY) throw new Error('Abra o terminal do VS Code e rode npm run configurar.')
  let hideInput = false
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!hideInput) process.stdout.write(chunk)
      callback()
    },
  })
  output.columns = process.stdout.columns
  const prompt = createInterface({ input: process.stdin, output, terminal: true })
  const cancelled = new AbortController()
  prompt.once('SIGINT', () => cancelled.abort())
  try {
    const options = { signal: cancelled.signal }
    const username = (await prompt.question('Usuário do MySQL [root]: ', options)).trim() || 'root'
    process.stdout.write('Senha do MySQL (digitação oculta): ')
    hideInput = true
    const password = await prompt.question('', options)
    return { username, password }
  } finally {
    if (hideInput) process.stdout.write('\n')
    prompt.close()
  }
}

function envValue(name, value) {
  for (const quote of ['', "'", '"', '`']) {
    const line = `${name}=${quote}${value}${quote}`
    if (parse(line)[name] === value && !/[\r\n]/.test(line)) return line
  }
  throw new Error('A senha tem caracteres que exigem configuração manual. Consulte .env.example.')
}

async function prepareDatabase(config) {
  const database = config.DB_NAME || 'casa_em_dia'
  const db = await mysql.createConnection({
    host: config.DB_HOST || '127.0.0.1',
    port: Number(config.DB_PORT || 3306),
    user: config.DB_USER || 'root',
    password: config.DB_PASSWORD || '',
    charset: 'utf8mb4',
    multipleStatements: true,
  })
  try {
    const identifier = escapeId(database, true)
    await db.query(`CREATE DATABASE IF NOT EXISTS ${identifier} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await db.query(`USE ${identifier}`)
    await db.query(await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8'))
    const [[{ novo }]] = await db.query(`SELECT NOT (
      EXISTS (SELECT 1 FROM usuarios) OR EXISTS (SELECT 1 FROM servicos)
      OR EXISTS (SELECT 1 FROM profissionais)
    ) AS novo`)
    if (novo) {
      const seed = await readFile(new URL('../database/seed.sql', import.meta.url), 'utf8')
      await db.beginTransaction()
      try {
        await db.query(seed)
        await db.commit()
      } catch (error) {
        await db.rollback()
        throw error
      }
    }
  } finally {
    await db.end()
  }
}

try {
  let settings = await readSettings()
  const firstRun = settings === null
  if (firstRun) {
    const { username, password } = await askCredentials()
    settings = [
      'PORT=3001', 'DB_HOST=127.0.0.1', 'DB_PORT=3306', 'DB_NAME=casa_em_dia',
      envValue('DB_USER', username), envValue('DB_PASSWORD', password),
    ].join('\n') + '\n'
  } else {
    console.log('Usando a configuração do .env que já existe.')
  }

  const secret = parse(settings).JWT_SECRET
  const needsSecret = !secret || secret.length < 32 || secret.startsWith('SUBSTITUA_')
  if (needsSecret) {
    const line = `JWT_SECRET=${randomBytes(32).toString('hex')}`
    settings = /^[\t ]*(?:export[\t ]+)?JWT_SECRET[\t ]*=/m.test(settings)
      ? settings.replace(/^[\t ]*(?:export[\t ]+)?JWT_SECRET[\t ]*=.*$/gm, line)
      : `${settings.trimEnd()}\n${line}\n`
  }
  await prepareDatabase(parse(settings))
  if (firstRun || needsSecret) await writeFile(envPath, settings, { mode: 0o600, flag: firstRun ? 'wx' : 'w' })
  console.log('Configuração concluída. Agora rode npm run local.')
} catch (error) {
  const messages = {
    ECONNREFUSED: 'Não consegui acessar o MySQL. Confira se o servidor está ligado e se a porta está correta.',
    ER_ACCESS_DENIED_ERROR: 'O MySQL recusou o acesso. Confira o usuário e a senha da sua conexão local.',
    ER_DBACCESS_DENIED_ERROR: 'Essa conta do MySQL precisa ter permissão para criar o banco e as tabelas.',
    ABORT_ERR: 'Configuração cancelada.',
  }
  console.error(messages[error.code] || error.message)
  process.exitCode = 1
}
