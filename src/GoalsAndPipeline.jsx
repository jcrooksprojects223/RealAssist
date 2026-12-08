import { useMemo, useState } from 'react'

const statuses = [
  'New Lead',
  'Pre-Approved',
  'Viewing Houses',
  'Under Contract',
  'Closing Scheduled',
  'Closed',
  'Paused',
  'Archived',
]

function loadGoals() {
  try {
    return JSON.parse(localStorage.getItem('ra_goals') || '[]')
  } catch {
    return []
  }
}

export default function GoalsAndPipeline({ clients = [] }) {
  const [goals, setGoals] = useState(loadGoals)
  const [form, setForm] = useState({
    annualCommissionGoal: '120000',
    annualSalesVolumeGoal: '5000000',
    homesGoal: '24',
    leadConversionGoal: '20',
    monthlyClosingGoal: '2',
    weeklyFollowUpGoal: '25',
  })

  const stats = useMemo(() => {
    const byStage = Object.fromEntries(
      statuses.map((status) => [
        status,
        clients.filter((client) => (client.status || 'New Lead') === status).length,
      ])
    )

    const activeClients = clients.filter(
      (client) => !['Closed', 'Paused', 'Archived'].includes(
        client.status || 'New Lead'
      )
    ).length

    const pipelineValue = clients.reduce(
      (total, client) => total + Number(client.pipelineValue || 0),
      0
    )

    const closedVolume = clients.reduce(
      (total, client) =>
        total + Number(
          client.status === 'Closed'
            ? (client.closedVolume || client.salePrice || 0)
            : 0
        ),
      0
    )

    const projectedCommission = clients.reduce(
      (total, client) =>
        total + Number(
          client.projectedCommission ||
          ((client.pipelineValue || 0) * 0.03)
        ),
      0
    )

    const today = new Date().toISOString().slice(0, 10)
    const followUpsDue = clients.filter(
      (client) => client.nextFollowUp && client.nextFollowUp <= today
    ).length

    return {
      activeClients,
      pipelineValue,
      closedVolume,
      projectedCommission,
      followUpsDue,
      byStage,
    }
  }, [clients])

  const commissionGoal = Number(form.annualCommissionGoal || 1)
  const commissionProgress = Math.min(
    Math.round((stats.projectedCommission / commissionGoal) * 100),
    100
  )

  function saveGoal() {
    const record = {
      id: crypto.randomUUID(),
      ...form,
      createdAt: new Date().toISOString(),
    }

    const nextGoals = [record, ...goals]
    setGoals(nextGoals)
    localStorage.setItem('ra_goals', JSON.stringify(nextGoals))
  }

  function resetGoals() {
    setGoals([])
    localStorage.removeItem('ra_goals')
  }

  function exportCsv() {
    const rows = [
      ['Metric', 'Value'],
      ['Active Clients', stats.activeClients],
      ['Under Contract', stats.byStage['Under Contract']],
      ['Viewing Houses', stats.byStage['Viewing Houses']],
      ['Closed Volume', stats.closedVolume],
      ['Pipeline Value', stats.pipelineValue],
      ['Projected Commission', stats.projectedCommission],
      ['Follow-Ups Due', stats.followUpsDue],
    ]

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
          .join(',')
      )
      .join('\n')

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv' })
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'real-assist-pipeline-report.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  function downloadJson() {
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ goals, stats }, null, 2)],
        { type: 'application/json' }
      )
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'real-assist-pipeline-report.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="goals-pipeline-page">
      <div className="goals-pipeline-heading">
        <p className="eyebrow">Pipeline</p>
        <h1>Goals + Pipeline</h1>
        <p>
          Track client stages, projected commission, follow-ups,
          closings, and goal progress.
        </p>
      </div>

      <div className="goals-pipeline-metrics">
        <article>
          <span>Active Clients</span>
          <strong>{stats.activeClients}</strong>
        </article>
        <article>
          <span>Under Contract</span>
          <strong>{stats.byStage['Under Contract'] || 0}</strong>
        </article>
        <article>
          <span>Viewing Houses</span>
          <strong>{stats.byStage['Viewing Houses'] || 0}</strong>
        </article>
        <article>
          <span>Closing This Month</span>
          <strong>{stats.byStage['Closing Scheduled'] || 0}</strong>
        </article>
        <article>
          <span>Pipeline Value</span>
          <strong>${stats.pipelineValue.toLocaleString()}</strong>
        </article>
        <article>
          <span>Projected Commission</span>
          <strong>${stats.projectedCommission.toLocaleString()}</strong>
        </article>
        <article>
          <span>Follow-Ups Due</span>
          <strong>{stats.followUpsDue}</strong>
        </article>
        <article>
          <span>Goal Progress</span>
          <strong>{commissionProgress}%</strong>
        </article>
      </div>

      <section className="goals-pipeline-panel">
        <h2>Set Goals</h2>

        <div className="goals-pipeline-form">
          {Object.entries(form).map(([key, value]) => (
            <label key={key}>
              <span>
                {key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, (character) =>
                    character.toUpperCase()
                  )}
              </span>
              <input
                type="number"
                value={value}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
              />
            </label>
          ))}
        </div>

        <div className="goals-pipeline-actions">
          <button type="button" onClick={saveGoal}>
            Set Goal
          </button>
          <button type="button" onClick={resetGoals}>
            Reset Goals
          </button>
          <button type="button" onClick={exportCsv}>
            Export CSV
          </button>
          <button type="button" onClick={downloadJson}>
            Download JSON
          </button>
          <button type="button" onClick={() => window.print()}>
            Print Report
          </button>
        </div>
      </section>

      <div className="goals-pipeline-grid">
        <section className="goals-pipeline-panel">
          <h2>Client Status Funnel</h2>

          {statuses.map((status) => {
            const count = stats.byStage[status] || 0
            const width = Math.min(count * 25, 100)

            return (
              <div className="goals-pipeline-stage" key={status}>
                <div>
                  <span>{status}</span>
                  <strong>{count}</strong>
                </div>
                <div className="goals-pipeline-bar">
                  <span style={{ width: `${width}%` }} />
                </div>
              </div>
            )
          })}
        </section>

        <section className="goals-pipeline-panel">
          <h2>Commission Goal Progress</h2>

          <div className="goals-pipeline-progress">
            <span style={{ width: `${commissionProgress}%` }} />
          </div>

          <p>
            ${stats.projectedCommission.toLocaleString()} projected toward
            {' '}${commissionGoal.toLocaleString()} goal.
          </p>
        </section>
      </div>
    </section>
  )
}