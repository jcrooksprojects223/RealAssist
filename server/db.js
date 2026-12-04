import pg from 'pg'

const { Pool } = pg

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false, // this connection is to PostgreSQL on your local machine
})

export default pool