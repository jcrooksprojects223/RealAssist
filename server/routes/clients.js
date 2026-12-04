import express from 'express'
import pool from '../db.js'

const router = express.Router()

const clientColumns = `
  id, name, phone, email, lender, status,
  next_follow_up AS "nextFollowUp", notes, tasks
`

// Load clients from PostgreSQL
router.get('/', async (request, response) => {
  try {
    const result = await pool.query(
      `SELECT ${clientColumns} FROM clients ORDER BY created_at DESC`
    )
    response.json(result.rows)
  } catch (error) {
    console.error(error)
    response.status(500).json({ error: 'Could not load clients.' })
  }
})

// Save a new client to PostgreSQL
router.post('/', async (request, response) => {
  try {
    const {
      name, phone, email, lender, status,
      nextFollowUp, notes = [], tasks = [],
    } = request.body

    if (!name?.trim()) {
      return response.status(400).json({ error: 'Client name is required.' })
    }

    const result = await pool.query(
      `INSERT INTO clients
        (name, phone, email, lender, status, next_follow_up, notes, tasks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING ${clientColumns}`,
      [
        name.trim(),
        phone || null,
        email || null,
        lender || null,
        status || 'New Lead',
        nextFollowUp || null,
        notes,
        tasks,
      ]
    )

    response.status(201).json(result.rows[0])
  } catch (error) {
    console.error(error)
    response.status(500).json({ error: 'Could not save client.' })
  }
})

export default router