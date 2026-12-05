import { pool } from '../server/db.js'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) throw new Error('Informe o e-mail da conta existente que será promovida.')
try {
  const [result] = await pool.execute(
    "UPDATE perfis p JOIN usuarios u ON u.id = p.user_id SET p.perfil = 'admin' WHERE u.email = ?",
    [email],
  )
  if (!result.affectedRows) throw new Error('Conta não encontrada. Cadastre-a pela aplicação primeiro.')
  console.log('Perfil atualizado para Administrador.')
} finally {
  await pool.end()
}
