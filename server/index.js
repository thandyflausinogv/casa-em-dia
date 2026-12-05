import app from './app.js'
import { jwtSecret } from './auth.js'
import { pool } from './db.js'

jwtSecret()
await pool.query('SELECT 1')
const port = Number(process.env.PORT || 3001)
app.listen(port, '0.0.0.0', () => console.log(`Casa em Dia disponível na porta ${port}.`))
