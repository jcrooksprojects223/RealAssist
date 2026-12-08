import 'dotenv/config'
import express from 'express'
import pool from './db.js'
import clientsRouter from './routes/clients.js'
import upcomingShowingsRouter from './routes/upcomingShowings.js'

const app = express()

app.use(express.json())

app.use('/api/clients', clientsRouter)
app.use('/api/upcoming-showings', upcomingShowingsRouter)

app.get('/api/health', (request, response) => {
  response.json({ ok: true })
})

app.get('/api/db-health', async (request, response) => {
  try {
    const result = await pool.query('SELECT current_database() AS database')
    response.json({ ok: true, ...result.rows[0] })
  } catch (error) {
    console.error('Database connection failed:', error.message)
    response.status(500).json({ ok: false, error: 'Database connection failed' })
  }
})

app.listen(3001, () => {
  console.log('Real Assist API running on http://localhost:3001')
})