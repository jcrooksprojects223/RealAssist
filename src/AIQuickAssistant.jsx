import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const actionWords = [
  'Go',
  'Enter',
  'Generate',
  'Save',
  'Submit',
  'Next',
  'Send',
  'Search',
  'Open',
]

const commandExamples = [
  'open clients',
  'open calendar',
  'open resources',
  'open upcoming showings',
  'create task call lender tomorrow',
  'add reminder follow up with Maria',
]

export default function AIQuickAssistant({ open, onClose, navigate, openProfile }) {
  const [listening, setListening] = useState(false)
  const [command, setCommand] = useState('')
  const [options, setOptions] = useState([])
  const [result, setResult] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => {
    if (!open) return

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      setResult('This browser uses typed commands. Speech recognition is unavailable.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => setListening(true)

    recognition.onend = () => setListening(false)

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((item) => item[0].transcript)
        .join('')

      setCommand(transcript)
    }

    recognition.onerror = (event) => {
      setListening(false)
      setResult(`Voice error: ${event.error}`)
    }

    recognitionRef.current = recognition
  }, [open])

  useEffect(() => {
    if (!open) return

    function handleEscape(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleEscape)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = ''
      recognitionRef.current?.stop()
    }
  }, [open, onClose])

  if (!open) return null

  function startListening() {
    try {
      recognitionRef.current?.start()
    } catch {
      setListening(true)
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
  }

 async function runCommand() {
  const text = command.trim()

  if (!text) {
    setResult('Say or type a command first.')
    return
  }

  const lower = text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  const searchText = text
    .replace(/^(open|go to|show|find|take me to|search)\s*/i, '')
    .replace(/['’]s profile$/i, '')
    .trim()

  const routes = [
    [['client', 'clients'], 'clients'],
    [['calendar', 'calender', 'schedule'], 'calendar'],
    [['resource', 'resources', 'resource brain'], 'resources'],
    [['upcoming showing', 'upcoming showings', 'showings'], 'upcoming-showings'],
    [['goals', 'pipeline', 'goals pipeline'], 'goals-pipeline'],
    [['property match', 'property search'], 'property-match'],
    [['dashboard', 'home'], 'dashboard'],
  ]

  for (const [aliases, page] of routes) {
    if (
      (lower.startsWith('open') ||
        lower.startsWith('go') ||
        lower.startsWith('show') ||
        lower.startsWith('take me')) &&
      aliases.some((alias) => lower.includes(alias))
    ) {
      navigate?.(page)
      setResult(`Opening ${page}.`)
      onClose()
      return
    }
  }

  const response = await fetch('/api/clients')
  if (!response.ok) {
    setResult('Could not search clients.')
    return
  }

  const clients = await response.json()

  const clientMatches = clients.filter((client) =>
    [
      client.name,
      client.phone,
      client.email,
      client.lender,
      client.status,
      client.nextFollowUp,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(searchText.toLowerCase()),
  )

  if (clientMatches.length === 1) {
    openProfile?.(clientMatches[0].id)
    setResult(`Opening ${clientMatches[0].name}'s profile.`)
    onClose()
    return
  }

  if (clientMatches.length > 1) {
    setResult(
      `Found ${clientMatches.length} client matches: ${clientMatches
        .map((client) => client.name)
        .join(', ')}`,
    )
    return
  }

  const pageMatches = Array.from(
    document.querySelectorAll('button, a, h1, h2, h3, strong, p'),
  ).filter((element) =>
    element.textContent
      ?.toLowerCase()
      .includes(searchText.toLowerCase()),
  )

  if (pageMatches.length > 0) {
    const clickableMatches = pageMatches
      .filter(
        (element) =>
          element.tagName === 'BUTTON' ||
          element.tagName === 'A',
      )
      .filter((element) =>
        element.textContent?.trim(),
      )
      .slice(0, 8)

    if (clickableMatches.length === 1) {
      clickableMatches[0].click()
      setResult(`Opening ${searchText}.`)
      onClose()
      return
    }

    if (clickableMatches.length > 1) {
      setOptions(
        clickableMatches.map((element) => ({
          label: element.textContent.trim(),
          action: () => element.click(),
        })),
      )

      setResult(
        `Found ${clickableMatches.length} matches. Choose one below.`,
      )
      return
    }
  }

  const tasks = JSON.parse(localStorage.getItem('ra_tasks') || '[]')
  const reminders = JSON.parse(
    localStorage.getItem('ra_reminders') || '[]',
  )
  const savedRecords = [...tasks, ...reminders]

  const savedMatches = savedRecords.filter((record) =>
    record.title
      ?.toLowerCase()
      .includes(searchText.toLowerCase()),
  )

  if (savedMatches.length > 0) {
    setResult(
      `Found saved records: ${savedMatches
        .map((record) => record.title)
        .join(', ')}`,
    )
    return
  }
  setResult(`No match found for "${searchText}".`)
}
  function saveTask(title) {
    const existing = JSON.parse(localStorage.getItem('ra_tasks') || '[]')
    localStorage.setItem(
      'ra_tasks',
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          title,
          createdAt: new Date().toISOString(),
        },
        ...existing,
      ]),
    )
  }

  function saveReminder(title) {
    const existing = JSON.parse(localStorage.getItem('ra_reminders') || '[]')
    localStorage.setItem(
      'ra_reminders',
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          title,
          createdAt: new Date().toISOString(),
        },
        ...existing,
      ]),
    )
  }

  return (
    <div
      className="ai-assistant-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="ai-assistant-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="AI Quick Assistant"
      >
        <div className="ai-assistant-header">
          <div>
            <p className="ai-assistant-kicker">Talk to Real Assist</p>
            <h2>Operate the app by voice</h2>
            <p>
              Speak or type a command to open features, create records,
              save notes, add tasks, and schedule reminders.
            </p>
            <small>
              Commands understand open, go to, take me to, click,
              create, add, dictate, and save.
            </small>
          </div>

          <button
            type="button"
            className="ai-assistant-close"
            aria-label="Close AI Quick Assistant"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ai-assistant-capture">
          <strong>
            {listening ? 'Listening...' : 'Voice captured. Save or route the command.'}
          </strong>

          <small>
            Your browser will ask for microphone permission the first time
            you listen.
          </small>

          <textarea
            aria-label="Voice command"
            value={command}
            placeholder="Try: create task call lender tomorrow"
            onChange={(event) => setCommand(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                runCommand()
              }
            }}
          />

          {result && (
            <p className="ai-assistant-result">{result}</p>
          )}
                    {result && (
            <p className="ai-assistant-result">{result}</p>
          )}

          {options.length > 0 && (
            <div className="ai-assistant-options">
              {options.map((option, index) => (
                <button
                  type="button"
                  key={`${option.label}-${index}`}
                  onClick={() => {
                    option.action()
                    setOptions([])
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ai-assistant-actions">
          <button
            type="button"
            className="primary"
            onClick={startListening}
          >
            Go: Start Listening
          </button>

          <button type="button" onClick={stopListening}>
            Stop Listening
          </button>

          <button type="button" onClick={runCommand}>
            Enter / Run Command
          </button>

          <button type="button" onClick={() => navigate?.('dashboard')}>
            Full Voice Page
          </button>
        </div>

        <div className="ai-assistant-words">
          <p>Action words</p>

          <div>
            {actionWords.map((action) => (
              <button
                type="button"
                key={action}
                onClick={() => setCommand(action)}
              >
                {action}
              </button>
            ))}
          </div>
        </div>

        {commandExamples.length > 0 && (
          <div className="ai-assistant-try">
            <p>Try saying</p>

            <div>
              {commandExamples.map((example) => (
                <button
                  type="button"
                  key={example}
                  onClick={() => setCommand(example)}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}