import 'dotenv/config'
import mysql from 'mysql2/promise'

export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'casa_em_dia',
  charset: 'utf8mb4',
  ...(process.env.DB_SSL_CA_BASE64 && {
    ssl: { ca: Buffer.from(process.env.DB_SSL_CA_BASE64, 'base64'), rejectUnauthorized: true },
  }),
  dateStrings: true,
  connectionLimit: 10,
})

export async function transaction(work) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await work(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
