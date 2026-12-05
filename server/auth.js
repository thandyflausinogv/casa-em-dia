import jwt from 'jsonwebtoken'
import { pool } from './db.js'
import { fail } from './validation.js'

const issuer = 'casa-em-dia'

export function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32 || secret.startsWith('SUBSTITUA_')) {
    throw new Error('Defina JWT_SECRET com uma chave aleatória de pelo menos 32 caracteres.')
  }
  return secret
}

export function signToken(id) {
  return jwt.sign({}, jwtSecret(), { subject: String(id), issuer, expiresIn: '8h' })
}

export async function authenticate(req, res, next) {
  const token = /^Bearer (\S+)$/.exec(req.get('authorization') || '')?.[1]
  if (!token) fail(401, 'Entre na sua conta para continuar.')
  let claims
  try {
    claims = jwt.verify(token, jwtSecret(), { issuer, algorithms: ['HS256'] })
  } catch {
    fail(401, 'Sua sessão expirou ou é inválida. Entre novamente.')
  }
  const [rows] = await pool.execute(
    'SELECT p.user_id, p.nome, p.perfil, u.email FROM perfis p JOIN usuarios u ON u.id = p.user_id WHERE u.id = ?',
    [claims.sub],
  )
  if (!rows.length) fail(401, 'Seu perfil não está disponível.')
  req.user = rows[0]
  next()
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.perfil !== role) fail(403, 'Seu perfil não tem permissão para esta ação.')
    next()
  }
}
