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

export default function AIQuickAssistant({ open, onClose, navigate }) {
  const [listening, setListening] = useState(false)
  const [command, setCommand] = useState('')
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

  function runCommand() {
    const text = command.trim()

    if (!text) {
      setResult('Say or type a command first.')
      return
    }

    const lower = text.toLowerCase()

    if (lower.includes('open clients') || lower.includes('go to clients')) {
      navigate?.('clients')
      setResult('Opening Clients.')
      onClose()
      return
    }

    if (lower.includes('open calendar') || lower.includes('go to calendar')) {
      navigate?.('calendar')
      setResult('Opening Calendar.')
      onClose()
      return
    }

    if (lower.includes('open resources')) {
      navigate?.('resources')
      setResult('Opening Resource Brain.')
      onClose()
      return
    }

    if (lower.includes('open upcoming') || lower.includes('open showing')) {
      navigate?.('upcoming-showings')
      setResult('Opening Upcoming Showings.')
      onClose()
      return
    }

    if (lower.startsWith('create task') || lower.startsWith('add task')) {
      const title = text.replace(/create task|add task/gi, '').trim()
      saveTask(title)
      setResult(`Task saved: ${title}`)
      return
    }

    if (lower.startsWith('add reminder')) {
      const title = text.replace(/add reminder/gi, '').trim()
      saveReminder(title)
      setResult(`Reminder saved: ${title}`)
      return
    }

    setResult(`Command received: ${text}`)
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
          />

          {result && (
            <p className="ai-assistant-result">{result}</p>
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