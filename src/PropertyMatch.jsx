import { useState } from 'react'
import ExcelJS from 'exceljs'
import * as XLSX from 'xlsx'

const STORAGE_KEY = 'ra_property_matches'
const usStates = [
  ['AL', 'Alabama'],
  ['AK', 'Alaska'],
  ['AZ', 'Arizona'],
  ['AR', 'Arkansas'],
  ['CA', 'California'],
  ['CO', 'Colorado'],
  ['CT', 'Connecticut'],
  ['DE', 'Delaware'],
  ['FL', 'Florida'],
  ['GA', 'Georgia'],
  ['HI', 'Hawaii'],
  ['ID', 'Idaho'],
  ['IL', 'Illinois'],
  ['IN', 'Indiana'],
  ['IA', 'Iowa'],
  ['KS', 'Kansas'],
  ['KY', 'Kentucky'],
  ['LA', 'Louisiana'],
  ['ME', 'Maine'],
  ['MD', 'Maryland'],
  ['MA', 'Massachusetts'],
  ['MI', 'Michigan'],
  ['MN', 'Minnesota'],
  ['MS', 'Mississippi'],
  ['MO', 'Missouri'],
  ['MT', 'Montana'],
  ['NE', 'Nebraska'],
  ['NV', 'Nevada'],
  ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'],
  ['NY', 'New York'],
  ['NC', 'North Carolina'],
  ['ND', 'North Dakota'],
  ['OH', 'Ohio'],
  ['OK', 'Oklahoma'],
  ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'],
  ['SD', 'South Dakota'],
  ['TN', 'Tennessee'],
  ['TX', 'Texas'],
  ['UT', 'Utah'],
  ['VT', 'Vermont'],
  ['VA', 'Virginia'],
  ['WA', 'Washington'],
  ['WV', 'West Virginia'],
  ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
]
function loadMatches() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export default function PropertyMatch({ onBack }) {
  const [matches, setMatches] = useState(loadMatches)
  const [editingId, setEditingId] = useState(null)
  const [success, setSuccess] = useState('')
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false)
  const [stateSearch, setStateSearch] = useState('')
  const [form, setForm] = useState({
    buyerCriteria: '',
    beds: '3',
    baths: '2',
    budget: '$350,000',
    city: 'Huntsville',
    state: 'AL',
    lifestyle: 'quiet family routine',
    school: 'strong elementary school',
    commute: '30 minutes',
    mustHaves: 'fenced yard, home office',
    dealBreakers: 'busy road, major foundation repairs',
  })

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function saveMatch(event) {
    event.preventDefault()

    if (!form.buyerCriteria.trim()) {
      setSuccess('Buyer criteria is required.')
      return
    }

    const record = {
      ...form,
      id: editingId || crypto.randomUUID(),
      updatedDate: new Date().toLocaleString(),
    }

    const nextMatches = editingId
      ? matches.map((match) =>
          match.id === editingId ? record : match
        )
      : [record, ...matches]

    setMatches(nextMatches)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextMatches))
    setEditingId(null)
    setSuccess('Property Match saved.')
  }

  function editMatch(match) {
    setEditingId(match.id)
    setForm({
      buyerCriteria: match.buyerCriteria,
      beds: match.beds,
      baths: match.baths,
      budget: match.budget,
      city: match.city,
      state: match.state || '',
      lifestyle: match.lifestyle,
      school: match.school,
      commute: match.commute,
      mustHaves: match.mustHaves,
      dealBreakers: match.dealBreakers,
    })
  }

  function deleteMatch(id) {
    const nextMatches = matches.filter((match) => match.id !== id)
    setMatches(nextMatches)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextMatches))
  }

  function searchGooglePropertyMatch(match) {
  const searchText = [
    match.city,
    match.state,
    `${match.beds} bedroom`,
    `${match.baths} bathroom`,
    match.budget,
  ].join(' ')

  window.open(
    `https://www.google.com/search?q=${encodeURIComponent(searchText)}`,
    '_blank',
    'noopener,noreferrer'
  )
}
  function resetForm() {
    setEditingId(null)
    setForm({
      buyerCriteria: '',
      beds: '3',
      baths: '2',
      budget: '$350,000',
      city: 'Huntsville',
      state: 'AL',
      lifestyle: 'quiet family routine',
      school: 'strong elementary school',
      commute: '30 minutes',
      mustHaves: 'fenced yard, home office',
      dealBreakers: 'busy road, major foundation repairs',
    })
  }

  async function copySummary() {
    const summary = [
      `Buyer criteria: ${form.buyerCriteria}`,
      `Beds: ${form.beds}`,
      `Baths: ${form.baths}`,
      `Budget: ${form.budget}`,
      `City: ${form.city}`,
      `State: ${form.state}`,
      `Lifestyle: ${form.lifestyle}`,
      `School preference: ${form.school}`,
      `Commute preference: ${form.commute}`,
      `Must-haves: ${form.mustHaves}`,
      `Deal breakers: ${form.dealBreakers}`,
    ].join('\n')

    await navigator.clipboard?.writeText(summary)
    setSuccess('Summary copied.')
  }

  async function downloadPropertyMatchExcel() {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Property Matches')

  worksheet.columns = [
    { header: 'Buyer Criteria', key: 'buyerCriteria', width: 40 },
    { header: 'Beds', key: 'beds', width: 10 },
    { header: 'Baths', key: 'baths', width: 10 },
    { header: 'Budget', key: 'budget', width: 15 },
    { header: 'City', key: 'city', width: 20 },
    { header: 'State', key: 'state', width: 12 },
    { header: 'Lifestyle', key: 'lifestyle', width: 25 },
    { header: 'School Preference', key: 'school', width: 25 },
    { header: 'Commute Preference', key: 'commute', width: 25 },
    { header: 'Must-Haves', key: 'mustHaves', width: 30 },
    { header: 'Deal Breakers', key: 'dealBreakers', width: 30 },
    { header: 'Updated ', key: 'updatedDate', width: 22 },
  ]

  worksheet.addRows(matches)

  worksheet.getRow(1).eachCell((cell) => {
    cell.font = {
      bold: true,
      color: { argb: 'FFFFFFFF' },
    }
    
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF075139' },
    }

    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
    }
  })

  worksheet.getRow(1).height = 28
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]

  const PropertyMatchDLDate = new Date()
    .toLocaleDateString('en-US')
    .replaceAll('/', '-')

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download =
    `Real Assist Property Matches-${PropertyMatchDLDate}.xlsx`

  link.click()
  URL.revokeObjectURL(url)

  setSuccess('Property Match file downloaded.')
}
const filteredStates = usStates.filter(([code, name]) =>
  `${code} ${name}`
    .toLowerCase()
    .includes(stateSearch.trim().toLowerCase())
)
  return (
    <section className="property-match-page">
      <div className="property-match-heading">
        <p className="eyebrow">Buyer Search</p>
        <h1>Property Match AI</h1>
        <p>
          Save buyer criteria and compare property preferences with
          neighborhoods, lifestyle needs, and deal breakers.
        </p>
      </div>

      {success && (
        <p className="property-match-success" role="status">
          {success}
        </p>
      )}

      <form
        className="property-match-form"
        onSubmit={saveMatch}
      >
        <label>
          <span>Buyer criteria</span>
          <textarea
            value={form.buyerCriteria}
            onChange={(event) =>
              updateField('buyerCriteria', event.target.value)
            }
            required
          />
        </label>

        {[
          ['beds', 'Beds'],
          ['baths', 'Baths'],
          ['budget', 'Budget'],
          ['city', 'City'],
          ['state', 'State'],
          ['lifestyle', 'Lifestyle'],
          ['school', 'School preference'],
          ['commute', 'Commute preference'],
          ['mustHaves', 'Must-haves'],
          ['dealBreakers', 'Deal breakers'],
        ].map(([field, label]) => (
          <label key={field}>
          <span>{label}</span>

          {field === 'state' ? (
              <div className="property-match-state-dropdown">
                <input
                  className="property-match-state-trigger"
                  value={
                    stateDropdownOpen
                      ? stateSearch
                      : usStates.find(([code]) => code === form.state)?.[1] || ''
                  }
                  placeholder="Search or select a state"
                  onFocus={() => setStateDropdownOpen(true)}
                  onChange={(event) => {
                    setStateSearch(event.target.value)
                    setStateDropdownOpen(true)
                  }}
                />

                {stateDropdownOpen && (
                  <div className="property-match-state-menu">
                    {filteredStates.map(([code, name]) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          updateField('state', code)
                          setStateSearch('')
                          setStateDropdownOpen(false)
                        }}
                      >
                        {name}
                      </button>
                    ))}

                    {filteredStates.length === 0 && (
                      <p>No states found.</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
            <input
              value={form[field]}
              onChange={(event) =>
                updateField(field, event.target.value)
              }
            />
          )}
        </label>
        ))}

        <div className="property-match-actions">
          <button type="submit" className="primary">
            {editingId ? 'Save Changes' : 'Save Buyer Criteria'}
          </button>
          <button type="button" onClick={resetForm}>
            Cancel
          </button>
          <button type="button" onClick={() => window.print()}>
            Print
          </button>
          <button type="button" onClick={copySummary}>
            Copy Summary
          </button>
          <button type="button" onClick={downloadPropertyMatchExcel}>
            Download Excel
          </button>
          <button type="button" onClick={onBack}>
            Back to Dashboard
          </button>
        </div>
      </form>

      <section className="property-match-list">
        <h2>Saved Entries</h2>

        {matches.length === 0 ? (
          <p>No saved property matches yet.</p>
        ) : (
          matches.map((match) => (
            <article
              className="property-match-card"
              key={match.id}
            >
              <h3>{match.buyerCriteria}</h3>
              <p>{match.updatedDate}</p>
              <p>
                {match.beds} bed / {match.baths} bath
                <br />
                Budget: {match.budget}
                <br />
                City: {match.city}, {match.state || ''}
              </p>

              <div className="property-match-card-actions">
                <button
                  type="button"
                  onClick={() => editMatch(match)}
                >
                  Edit
                </button>               
                <button
                  type="button"
                  onClick={() => deleteMatch(match.id)}
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => searchGooglePropertyMatch(match)}
                >
                  Search Google
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </section>
  )
}