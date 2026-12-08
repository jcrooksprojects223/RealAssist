import express from 'express'
import pool from '../db.js'

const router = express.Router()

router.get('/', async (request, response) => {
  try {
    const result = await pool.query(`
      SELECT
        s.id,
        s.client_id AS "clientId",
        c.name AS client,
        s.address,
        s.showing_date AS date,
        s.showing_time AS time,
        s.notes,
        s.created_at AS "createdAt"
      FROM public."upcomingShowings" s
      JOIN public.clients c ON c.id = s.client_id
      ORDER BY s.showing_date ASC NULLS LAST,
               s.showing_time ASC NULLS LAST,
               s.created_at DESC
    `)

    response.json(result.rows)
  } catch (error) {
    console.error(error)
    response.status(500).json({
      error: 'Could not load upcoming showings.',
    })
  }
})

router.post('/', async (request, response) => {
  try {
    const {
      clientId,
      address,
      date = null,
      time = null,
      notes = '',
    } = request.body

    if (!clientId) {
      return response.status(400).json({
        error: 'Client is required.',
      })
    }

    if (!address?.trim()) {
      return response.status(400).json({
        error: 'Property or showing title is required.',
      })
    }

    const result = await pool.query(`
      INSERT INTO public."upcomingShowings"
        (client_id, address, showing_date, showing_time, notes)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        id,
        client_id AS "clientId",
        address,
        showing_date AS date,
        showing_time AS time,
        notes,
        created_at AS "createdAt"
    `, [
      clientId,
      address.trim(),
      date || null,
      time || null,
      notes,
    ])

    const clientResult = await pool.query(
      'SELECT name FROM public.clients WHERE id = $1',
      [clientId]
    )

    response.status(201).json({
      ...result.rows[0],
      client: clientResult.rows[0]?.name || '',
    })
  } catch (error) {
    console.error(error)
    response.status(500).json({
      error: 'Could not save showing.',
    })
  }
})

export default router