import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import ExcelJS from 'exceljs'
import './ClientProfile.css'

const tabs = [
  'Overview',
  'Dream Sheet',
  'Properties',
  'Communication',
  'Lender',
  'Documents',
  'Tasks',
  'Notes',
  'Calendar',
  'Transaction',
  'Net Sheets',
  'Resources',
  'Moving',
  'What-If Plans',
  'Timeline',
  'Progress',
]

const fieldsByTab = {
  'Dream Sheet': [
    'desiredCity', 'desiredCounty', 'desiredZip', 'budgetRange',
    'bedrooms', 'bathrooms', 'garage', 'yard', 'schoolPreference',
    'commutePreference', 'accessibilityNeeds', 'pets', 'familyNeeds',
    'workFromHomeNeeds', 'mustHaves', 'niceToHaves', 'dealBreakers',
    'favoriteStyles', 'favoriteColors', 'whatTheyLove',
    'whatMattersMost', 'emotionalReason', 'timeline',
    'loanReadinessNotes',
  ],
  Properties: [
    'propertyAddress', 'mlsLink', 'price', 'bedrooms', 'bathrooms',
    'squareFeet', 'city', 'status', 'dateShared', 'showingDate',
    'clientReaction', 'likedFeatures', 'dislikedFeatures', 'concerns',
    'agentNotes',
  ],
  Communication: [
    'communicationType', 'dateTime', 'direction', 'subject', 'message',
    'relatedProperty', 'relatedTask', 'relatedLender', 'followUpDate',
    'status',
  ],
  Lender: [
    'lenderName', 'company', 'lenderPhone', 'lenderEmail', 'loanType',
    'preApprovalAmount', 'preApprovalExpiration', 'conditionsNeeded',
    'lastLenderUpdate', 'nextLenderFollowUp', 'communicationNotes',
  ],
  Documents: [
    'fileName', 'documentType', 'expirationDate', 'status', 'notes',
    'relatedTransactionId', 'requiresSignature', 'signedStatus',
    'brokerReviewRequired', 'retentionCategory', 'retentionYears',
  ],
  Tasks: [
    'title', 'description', 'dueDate', 'priority', 'status',
    'relatedType', 'relatedId', 'assignedTo',
  ],
  Notes:[
    'noteName',
    'note'
  ],
  Transaction: [
    'propertyAddress', 'status', 'purchasePrice', 'earnestMoney',
    'inspectionDeadline', 'appraisalStatus', 'loanStatus',
    'closingDate', 'titleCompany', 'notes',
  ],
  'Net Sheets': [
    'propertyAddress', 'transactionId', 'dealType', 'buyerOrSeller',
    'salesPrice', 'commissionPercent', 'brokerSplit', 'referralFee',
    'transactionFee', 'sellerConcessions', 'buyerClosingCosts',
    'sellerClosingCosts', 'estimatedTaxes', 'insuranceEstimate',
    'hoaFees', 'repairsCredit', 'homeWarranty', 'notes', 'status',
  ],
}

const calendarEventTypes = [
  'Showing',
  'Consultation',
  'Inspection',
  'Closing',
  'Lender Follow-Up',
  'Family Reminder',
  'Post-Closing Reminder',
]

const infoCards = {
  Resources: [
    [
      'Resource Brain',
      'Down payment, VA, USDA, homestead, moving, and local assistance records connect here.',
    ],
    [
      'Verification',
      'Verify resource and program information with the provider before sharing it as current.',
    ],
  ],
  Moving: [
    [
      'Move-in checklist',
      'Track utilities, movers, cleaning, address updates, and the final walkthrough.',
    ],
    [
      'Move-out checklist',
      'Track rental details, storage, keys, receipts, and move-out photos.',
    ],
  ],
  'What-If Plans': [
    [
      'Client scenario plans',
      'Save scenario notes with this client’s records.',
    ],
    [
      'Simulator',
      'Use the What-If Simulator to create a scenario plan.',
    ],
  ],
}

function storageKey(clientId) {
  return `real-assist-client-profile-${clientId}`
}

function readSavedEntries(clientId) {
  try {
    const saved = localStorage.getItem(storageKey(clientId))
    return saved ? JSON.parse(saved) : {}
  } catch {
    return {}
  }
}

function labelFor(field) {
  return field
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (letter) => letter.toUpperCase())
}

function isLongField(field) {
  return /notes|message|assumptions|mustHaves|niceToHaves|dealBreakers|concerns|features|reason/i.test(
    field
  )
}

function isDateField(field) {
  return /date|deadline|expiration/i.test(field)
}

function display(value) {
  if (value == null || value === '') return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function ProfileCard({ title, children }) {
  return (
    <section className="client-profile-panel">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  )
}

function FieldGrid({ fields, values, onChange }) {
  return (
    <div className="client-profile-fields">
      {fields.map((field) => (
        <label
        className={`client-profile-field ${
          field === 'note' ? 'client-profile-note-field' : '' }`}
        key={field}>
          <span>{labelFor(field)}</span>
                      {isLongField(field) ? (
              <textarea
              value={values[field] || ''}
              style={
                field === 'note'
                  ? {
                      display: 'block',
                      width: '100%',
                      height: '180px',
                      minHeight: '180px',
                      boxSizing: 'border-box',
                      resize: 'none',
                      border: '1px solid #d6cdbd',
                      borderRadius: '12px',
                      padding: '14px',
                    }
                  : undefined
              }
              onChange={(event) =>
                onChange({ ...values, [field]: event.target.value })
              }
            />
            ) : (
            <input
              type={isDateField(field) ? 'date' : 'text'}
              value={values[field] || ''}
              onChange={(event) =>
                onChange({ ...values, [field]: event.target.value })
              }
            />
          )}
        </label>
      ))}
    </div>
  )
}

function SavedRecords({ records, onDownloadNote }) {
  if (!records?.length) {
    return <p className="client-profile-empty">No saved records.</p>
  }

  return (
    <div className="client-profile-saved-records">
      {records.map((record, index) => (
        <article key={`${record.savedAt || 'record'}-${index}`}>
          {Object.entries(record)
            .filter(([key]) => key !== 'savedAt')
            .map(([key, value]) => (
              <p key={key}>
                <strong>{labelFor(key)}:</strong> {display(value)}
              </p>
            ))}
        {onDownloadNote && (
                    <button
            className="client-profile-primary"
            type="button"
            onClick={() => onDownloadNote(record)}
          >
            Download Note
          </button>
          )}
        </article>
      ))}
    </div>
  )
}

function InfoGrid({ items }) {
  return (
    <div className="client-profile-info-grid">
      {items.map(([title, description]) => (
        <article key={title}>
          <h3>{title}</h3>
          <p>{description}</p>
        </article>
      ))}
    </div>
  )
}

export default function ClientProfilePage({ client,setClients,
  onUpdateStatus,
  onOpenGoals,initialTab = 'Overview',}) {
  const [activeTab, setActiveTab] = useState('Overview')
  const [tabSearch, setTabSearch] = useState('')
  const [tabMenuOpen, setTabMenuOpen] = useState(false)
  const [statusDraft, setStatusDraft] = useState(client?.status ?? '')
  const [panelDraft, setPanelDraft] = useState({})
  const [savedEntries, setSavedEntries] = useState(() =>
    client ? readSavedEntries(client.id) : {}
  )
  const [notice, setNotice] = useState('')

  useEffect(() => {
    setStatusDraft(client?.status ?? '')
    setSavedEntries(client ? readSavedEntries(client.id) : {})
    setPanelDraft({})
    setActiveTab(initialTab)
  }, [client?.id, initialTab])

  const filteredTabs = tabs.filter((tab) =>
    tab.toLowerCase().includes(tabSearch.trim().toLowerCase())
  )

  if (!client) {
    return <p className="client-profile-empty">Client not found.</p>
  }

  const activeRecords = savedEntries[activeTab] || []
  function saveNote() {
  const noteName = String(panelDraft.noteName || '').trim()
  const note = String(panelDraft.note || '').trim()
  if (!noteName) {
    setNotice('Enter a name for this note.')
    return
  }
  if (!note) {
    setNotice('Enter a note before saving.')
    return
  }
  saveEntry('Notes', { noteName, note })
}

function downloadNote(record) {
  const noteName = String(record.noteName || 'Client Note').trim()
  const note = String(record.note || '').trim()

  if (!noteName || !note) return

  const safeName =
    noteName
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-|-$/g, '') || 'client-note'

  const documentHtml = `
    <html>
      <head>
        <meta charset="utf-8">
      </head>
      <body>
        <h1>${noteName}</h1>
        <p><strong>Client:</strong> ${client.name}</p>
        <p>${note.replace(/\n/g, '<br>')}</p>
      </body>
    </html>
  `

  const blob = new Blob(['\ufeff', documentHtml], {
    type: 'application/msword;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${safeName}.doc`
  document.body.appendChild(link)
  link.click()
  link.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
  function downloadAllNotes(records) {
    if (!records.length) return

    const noteContent = records
      .map((record) => `
        <h2>${record.noteName || 'Client Notes'}</h2>
        <p>${String(record.note || '').replace(/\n/g, '<br>')}</p>
        <hr>
      `)
      .join('')

    const documentHtml = `
      <html>
        <head><meta charset="utf-8"></head>
        <body>
          <h1>${client.name} - Notes</h1>
          ${noteContent}
        </body>
      </html>
    `

    const blob = new Blob(['\ufeff', documentHtml], {
      type: 'application/msword;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${client.name}-notes.doc`
    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const progress =
    client.progress == null || client.progress === ''
      ? null
      : Number(client.progress)

  function saveEntry(tab = activeTab, values = panelDraft) {
    const record = {
      ...values,
      savedAt: new Date().toISOString(),
    }

    setSavedEntries((current) => {
      const updated = {
        ...current,
        [tab]: [...(current[tab] || []), record],
      }

      localStorage.setItem(storageKey(client.id), JSON.stringify(updated))
      return updated
    })

    setPanelDraft({})
    setNotice(`${tab} saved.`)
  }

  function chooseTab(tab) {
    setActiveTab(tab)
    setTabMenuOpen(false)
    setTabSearch('')
    setPanelDraft({})
    setNotice('')
  }

  function saveStatus() {
    if (statusDraft !== (client.status ?? '')) {
      onUpdateStatus?.(statusDraft)
    }
  }

  function callClient() {
    if (client.phone) window.location.href = `tel:${client.phone}`
  }

  function textClient() {
    if (client.phone) window.location.href = `sms:${client.phone}`
  }

  function emailClient() {
    if (client.email) window.location.href = `mailto:${client.email}`
  }

function buildProfileSummaryRows() {
  const rows = [
    ['Overview - Client Name', client.name],
    ['Overview - Phone', client.phone],
    ['Overview - Email', client.email],
    ['Overview - Status', client.status],
    ['Overview - Lender', client.lender],
    ['Overview - Next Follow-Up', client.nextFollowUp],
  ]

  ;(Array.isArray(client.tasks) ? client.tasks : []).forEach((task, index) => {
    rows.push([
      `Tasks - Direct Task ${index + 1}`,
      display(typeof task === 'object' ? task.title : task),
    ])
  })

  ;(Array.isArray(client.notes) ? client.notes : []).forEach((note, index) => {
    rows.push([
      `Notes - Direct Note ${index + 1}`,
      display(typeof note === 'object' ? note.note : note),
    ])
  })

  Object.entries(savedEntries).forEach(([tabName, records]) => {
    ;(Array.isArray(records) ? records : []).forEach((record, index) => {
      const details = Object.entries(record)
        .filter(([key]) => key !== 'savedAt')
        .map(([key, value]) => `${labelFor(key)}: ${display(value)}`)
        .join('\n')

      rows.push([
        `${tabName} - Record ${index + 1}`,
        details || '—',
      ])
    })
  })

  return rows
}

  async function downloadProfile(format) {
    const rows = buildProfileSummaryRows()

    const safeName =
      String(client.name || 'client')
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/^-|-$/g, '') || 'client'

    if (format === 'word') {
  const tabSections = tabs
    .filter((tabName) => tabName !== 'Overview')
    .map((tabName) => {
      const records = savedEntries[tabName] || []

      if (!records.length) return ''

      const paragraphs = records
        .map((record, index) => {
          const details = Object.entries(record)
            .filter(([key]) => key !== 'savedAt')
            .map(([key, value]) => {
              const fieldName = labelFor(key)
              const fieldValue = display(value)
              return `${fieldName} is ${fieldValue}`
            })
            .join('. ')

          return `
            <p>
              ${tabName} record ${index + 1}: ${details}.
            </p>
          `
        })
        .join('')

      return `
        <h2>${tabName}</h2>
        ${paragraphs}
      `
    })
    .join('')

  const documentHtml = `
    <html>
      <head><meta charset="utf-8"></head>
      <body>
        <h1>${display(client.name)} Client Profile Summary</h1>
        <p>
          This summary contains the overview and saved information for
          ${display(client.name)}.
        </p>
        ${tabSections}
      </body>
    </html>
  `

  downloadBlob(
    new Blob(['\ufeff', documentHtml], {
      type: 'application/msword;charset=utf-8',
    }),
    `${safeName}-profile-summary.doc`,
  )
}

   if (format === 'excel') {
  const workbook = new ExcelJS.Workbook()   
  function cleanSheetName(name) {
    return name
      .replace(/[\\/?*[\]:]/g, ' ')
      .slice(0, 31)
      .trim() || 'Sheet'
  }

  function addSheet(tabName, fields, records = []) {
    const worksheet = workbook.addWorksheet(cleanSheetName(tabName))

  worksheet.columns = [
    { header: 'Record', key: 'record', width: 16 },
    ...fields.map((field) => ({
      header: labelFor(field),
      key: field,
      width: 24,
    })),
  ]

  records.forEach((record, index) => {
    worksheet.addRow({
      record: `Record ${index + 1}`,
      ...record,
    })
  })

  worksheet.getRow(1).eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF064E3B' },
    }

    cell.font = {
      color: { argb: 'FFFFFFFF' },
      bold: true,
    }
  })
  }

  addSheet('Overview', [
    'name',
    'phone',
    'email',
    'status',
    'lender',
    'nextFollowUp',
  ], [{
    name: client.name,
    phone: client.phone,
    email: client.email,
    status: client.status,
    lender: client.lender,
    nextFollowUp: client.nextFollowUp,
  }])

  Object.entries(fieldsByTab).forEach(([tabName, fields]) => {
    if (tabName === 'Tasks' || tabName === 'Notes') return

    addSheet(
      tabName,
      fields,
      Array.isArray(savedEntries[tabName])
        ? savedEntries[tabName]
        : [],
    )
  })

  const taskFields = fieldsByTab.Tasks
  addSheet(
    'Tasks',
    taskFields,
    [
      ...(Array.isArray(client.tasks) ? client.tasks : []).map((task) =>
        typeof task === 'object'
          ? task
          : { title: task },
      ),
      ...(Array.isArray(savedEntries.Tasks) ? savedEntries.Tasks : []),
    ],
  )

  const noteFields = ['noteName', 'note']
  addSheet(
    'Notes',
    noteFields,
    [
      ...(Array.isArray(client.notes) ? client.notes : []).map((note) =>
        typeof note === 'object'
          ? note
          : { noteName: 'Note', note },
      ),
      ...(Array.isArray(savedEntries.Notes) ? savedEntries.Notes : []),
    ],
  )

  addSheet(
    'Calendar',
    ['title', 'date', 'notes', 'eventType'],
    Array.isArray(savedEntries.Calendar)
      ? savedEntries.Calendar
      : [],
  )

  addSheet(
    'Resources',
    ['notes'],
    Array.isArray(savedEntries.Resources)
      ? savedEntries.Resources
      : [],
  )

  addSheet(
    'Moving',
    ['notes'],
    Array.isArray(savedEntries.Moving)
      ? savedEntries.Moving
      : [],
  )

  addSheet(
    'What-If Plans',
    ['notes'],
    Array.isArray(savedEntries['What-If Plans'])
      ? savedEntries['What-If Plans']
      : [],
  )

  addSheet(
    'Timeline',
    ['createdAt', 'updatedAt', 'notes', 'tasks'],
    [{
      createdAt: client.createdAt,
      updatedAt: client.updatedAt,
      notes: (Array.isArray(client.notes) ? client.notes : []).join(', '),
      tasks: tasks.map((task) => display(task.title || task)).join(', '),
    }],
  )

  addSheet(
    'Progress',
    ['status', 'nextFollowUp', 'openTasks', 'progress', 'documents'],
    [{
      status: client.status,
      nextFollowUp: client.nextFollowUp,
      openTasks: tasks.length,
      progress:
        client.progress == null ? '' : `${client.progress}%`,
      documents:
        documents.length + (client.documents?.length || 0),
    }],
  )

  const buffer = await workbook.xlsx.writeBuffer()

  downloadBlob(
  new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }),
  `${safeName}-profile-summary.xlsx`,
)
}
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

  function addCalendarEvent(eventType) {
    saveEntry('Calendar', { ...panelDraft, eventType })
  }

  function saveCommunication(action) {
    saveEntry('Communication', {
      ...panelDraft,
      action,
      phone: client.phone,
      email: client.email,
    })

    if (action === 'call') callClient()
    if (action === 'email') emailClient()
    if (action === 'message') textClient()
  }

  const documents = savedEntries.Documents || []
  const tasks = [
    ...(Array.isArray(client.tasks) ? client.tasks : []),
    ...(savedEntries.Tasks || []),
  ]

  return (
    <main className="client-profile-main">
      <div className="client-profile-content">
        <section className="client-profile-header">
          <p className="client-profile-eyebrow">CLIENT PROFILE</p>
          <h1>{client.name}</h1>
          <p className="client-profile-contact">
            {client.phone || '—'} · {client.email || '—'}
          </p>

          {progress !== null && Number.isFinite(progress) && (
            <>
              <div className="client-profile-progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
              <p className="client-profile-progress-label">
                {progress}% complete{client.status ? ` - ${client.status}` : ''}
              </p>
            </>
          )}

          <div className="client-profile-actions">
            <label className="client-profile-status">
              <span>Status</span>
              <input
                value={statusDraft}
                onChange={(event) => setStatusDraft(event.target.value)}
                onBlur={saveStatus}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.currentTarget.blur()
                }}
              />
            </label>

            <button
              className="client-profile-primary"
              type="button"
              onClick={() => chooseTab('Communication')}
            >
              Message Client
            </button>
            <button type="button" onClick={callClient} disabled={!client.phone}>
              Call Client
            </button>
            <button type="button" onClick={emailClient} disabled={!client.email}>
              Email Client
            </button>
            <button type="button" onClick={() => chooseTab('Tasks')}>
              Add Task
            </button>
            <button type="button" onClick={() => chooseTab('Calendar')}>
              Add Event
            </button>
            <button type="button" onClick={() => chooseTab('Documents')}>
              Upload Document
            </button>
                      <div className="client-profile-button-row">
            <button
              className="client-profile-primary"
              type="button"
              onClick={() => downloadProfile('excel')}
            >
              Download Excel Summary
            </button>

            <button
              className="client-profile-primary"
              type="button"
              onClick={() => downloadProfile('word')}
            >
              Download Word Summary
            </button>
          </div>
          </div>
        </section>

        <div className="client-profile-tab-picker">
          <button
            className="client-profile-tab-picker-button"
            type="button"
            aria-expanded={tabMenuOpen}
            onClick={() => setTabMenuOpen((open) => !open)}
          >
            <span>{activeTab}</span>
            <span aria-hidden="true">{tabMenuOpen ? '▲' : '▼'}</span>
          </button>

          {tabMenuOpen && (
            <div className="client-profile-tab-menu">
              <input
                type="search"
                value={tabSearch}
                onChange={(event) => setTabSearch(event.target.value)}
                placeholder="Search client tabs"
                aria-label="Search client tabs"
              />

              <div className="client-profile-tab-options">
                {filteredTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={activeTab === tab ? 'active' : ''}
                    onClick={() => chooseTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
                {filteredTabs.length === 0 && (
                  <p className="client-profile-empty">No matching tabs.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {notice && <p className="client-profile-notice">{notice}</p>}

        {activeTab === 'Overview' && (
          <div className="client-profile-overview">
            <ProfileCard title="Status">
              <p className="client-profile-card-value">{display(client.status)}</p>
              {progress !== null && Number.isFinite(progress) && (
                <p className="client-profile-detail">Progress {progress}%</p>
              )}
            </ProfileCard>

            <ProfileCard title="Lender">
              <p className="client-profile-card-value">{display(client.lender)}</p>
            </ProfileCard>

            <ProfileCard title="Documents">
              <p className="client-profile-card-value">
                {documents.length + (client.documents?.length || 0)}
              </p>
              <p className="client-profile-detail">Saved document records</p>
            </ProfileCard>

            <ProfileCard title="Pipeline">
            <p className="client-profile-detail">
              Next follow-up: {display(client.nextFollowUp)}
            </p>

            <button
              className="client-profile-primary"
              type="button"
              onClick={onOpenGoals}
            >
              Open Goals
            </button>
          </ProfileCard>
          </div>
        )}

        {fieldsByTab[activeTab] && (
          <ProfileCard title={activeTab}>
            {activeTab === 'Documents' && (
              <label className="client-profile-file-picker">
                Select file for document metadata
                <input
                  type="file"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) {
                      setPanelDraft((current) => ({
                        ...current,
                        fileName: file.name,
                      }))
                    }
                  }}
                />
              </label>
            )}

            <FieldGrid
              fields={fieldsByTab[activeTab]}
              values={panelDraft}
              onChange={setPanelDraft}
            />

            {activeTab === 'Communication' ? (
              <div className="client-profile-button-row">
                <button type="button" onClick={() => saveCommunication('message')}>
                  Send Message
                </button>
                <button type="button" onClick={() => saveCommunication('call')}>
                  Log Call
                </button>
                <button type="button" onClick={() => saveCommunication('email')}>
                  Log Email
                </button>
                <button type="button" onClick={() => saveCommunication('save')}>
                  Save Note
                </button>
                <button type="button" onClick={() => saveCommunication('follow-up')}>
                  Create Follow-Up
                </button>
                <button type="button" onClick={() => window.print()}>
                  Print Communication Log
                </button>
              </div>
              ) : activeTab === 'Notes' ? (
                <div className="client-profile-button-row">
                  <button
                  className="client-profile-primary"
                  type="button"
                  disabled={!panelDraft.noteName?.trim() || !panelDraft.note?.trim()}
                  onClick={saveNote}>
                  Save Note
                </button>
                 <button
                  className="client-profile-primary"
                  type="button"
                  disabled={!activeRecords.length}
                  onClick={() => downloadAllNotes(activeRecords)}
                >
                  Download All Notes
                </button>
                </div>
            ) : (
              <div className="client-profile-button-row">
                <button
                  className="client-profile-primary"
                  type="button"
                  onClick={() => saveEntry()}
                >
                  Save {activeTab}
                </button>
                <button type="button" onClick={() => window.print()}>
                  Print
                </button>
                <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    buildProfileSummaryRows()
                      .map(([label, value]) => `${label}: ${display(value)}`)
                      .join('\n\n')
                  )
                }}
              >
                Copy Summary
              </button>
              </div>
            )}

            <SavedRecords records={activeRecords} onDownloadNote={activeTab === 'Notes' ? downloadNote : undefined}/>
          </ProfileCard>
        )}

        {activeTab === 'Calendar' && (
          <ProfileCard title="Calendar">
            <FieldGrid
              fields={['title', 'date', 'notes']}
              values={panelDraft}
              onChange={setPanelDraft}
            />
            <div className="client-profile-button-row">
              {calendarEventTypes.map((eventType) => (
                <button
                  key={eventType}
                  type="button"
                  onClick={() => addCalendarEvent(eventType)}
                >
                  Add {eventType}
                </button>
              ))}
            </div>
            <SavedRecords records={activeRecords} />
          </ProfileCard>
        )}

        {infoCards[activeTab] && (
          <ProfileCard title={activeTab}>
            <InfoGrid items={infoCards[activeTab]} />
            <FieldGrid
              fields={['notes']}
              values={panelDraft}
              onChange={setPanelDraft}
            />
            <button
              className="client-profile-primary"
              type="button"
              onClick={() => saveEntry()}
            >
              Save {activeTab} Notes
            </button>
            <SavedRecords records={activeRecords} />
          </ProfileCard>
        )}

        {activeTab === 'Timeline' && (
          <ProfileCard title="Timeline">
            <p className="client-profile-detail">
              Created: {display(client.createdAt)}
            </p>
            <p className="client-profile-detail">
              Updated: {display(client.updatedAt)}
            </p>
            <p className="client-profile-detail">
             Notes: {
              [
                ...(Array.isArray(client.notes) ? client.notes : []),
                ...(savedEntries.Notes || []).map(
                  (note) => note.noteName || note.note,
                ),
              ].map(display).join(', ') || '—'
            }
            </p>
            <p className="client-profile-detail">
              Tasks: {tasks.map((task) => display(task.title || task)).join(', ') || '—'}
            </p>
            <SavedRecords records={activeRecords} />
          </ProfileCard>
        )}

        {activeTab === 'Progress' && (
          <ProfileCard title="Progress">
            <p className="client-profile-detail">Current status: {display(client.status)}</p>
            <p className="client-profile-detail">
              Next follow-up: {display(client.nextFollowUp)}
            </p>
            <p className="client-profile-detail">
              Open tasks: {tasks.length}
            </p>
            <p className="client-profile-detail">
              Saved documents: {documents.length + (client.documents?.length || 0)}
            </p>
            {progress !== null && Number.isFinite(progress) && (
              <>
                <div className="client-profile-progress-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <p className="client-profile-progress-label">
                  {progress}% complete
                </p>
              </>
            )}
          </ProfileCard>
        )}
      </div>
    </main>
  )
}