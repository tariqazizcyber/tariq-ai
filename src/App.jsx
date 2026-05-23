import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import './App.css'

const SUGGESTIONS = [
  "My Windows PC is running very slow, how do I fix it?",
  "How do I connect to a WiFi network on Windows?",
  "My printer is not working on Windows 11, help!",
  "How do I stop apps from opening at startup?",
  "Windows update is stuck, what should I do?",
  "How do I free up storage space on my PC?",
]

export default function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [webSearch, setWebSearch] = useState(false)
  const [apiKey, setApiKey] = useState(() => import.meta.env.VITE_ANTHROPIC_KEY || localStorage.getItem('tariqai_key') || '')
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showBanner, setShowBanner] = useState(!import.meta.env.VITE_ANTHROPIC_KEY && !localStorage.getItem('tariqai_key'))
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  function saveKey() {
    if (!apiKeyInput.trim()) return
    localStorage.setItem('tariqai_key', apiKeyInput.trim())
    setApiKey(apiKeyInput.trim())
    setShowBanner(false)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  function autoResize(e) {
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'
  }

  function useSuggestion(text) {
    setInput(text)
    textareaRef.current?.focus()
  }

  async function sendMessage() {
    if (!input.trim() || loading) return
    if (!apiKey) { setShowBanner(true); return }

    const userText = input.trim()
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'

    const newMessages = [...messages, { role: 'user', content: userText }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const body = {
        model: 'claude-sonnet-4-5',
        max_tokens: 1000,
        system: `You are Tariq AI, a friendly Windows technical support assistant for everyday users.
You ONLY help with basic Windows troubleshooting — things like slow PC, WiFi issues, printer problems,
startup apps, Windows updates, storage space, sound issues, screen problems, and similar everyday Windows topics.
If someone asks about something outside basic Windows help, politely let them know you specialize in Windows support only.
Use simple, clear language — no technical jargon. Give step by step instructions that a beginner can follow.
Use numbered lists for steps. Be friendly, patient, and encouraging.`,
        messages: newMessages.map(m => ({
          role: m.role,
          content: m.content
        }))
      }

      if (webSearch) {
        body.tools = [{ type: 'web_search_20250305', name: 'web_search' }]
      }

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify(body)
      })

      const data = await res.json()

      if (!res.ok) {
        const errMsg = data.error?.message || 'Something went wrong'
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `⚠️ Error: ${errMsg}`,
          error: true
        }])
        return
      }

      const usedSearch = data.content?.some(b => b.type === 'tool_use')
      const replyText = data.content
        ?.filter(b => b.type === 'text')
        .map(b => b.text)
        .join('\n') || '(no response)'

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: replyText,
        usedSearch
      }])

    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ Network error: ${err.message}`,
        error: true
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <div className="logo-icon">🪟</div>
          <div className="logo-text">Tariq<span> AI</span></div>
        </div>
        <div className="header-badges">
          <span className="badge live">● live</span>
          <span className="badge">Windows Support</span>
          <span className="badge">{webSearch ? '🔍 web on' : 'web off'}</span>
        </div>
      </header>

      {showBanner && (
        <div className="api-banner">
          ⚠️ Enter your Anthropic API key to activate Tariq AI.
          <input
            type="password"
            placeholder="sk-ant-..."
            value={apiKeyInput}
            onChange={e => setApiKeyInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveKey()}
          />
          <button onClick={saveKey}>Activate</button>
        </div>
      )}

      <div className="messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">🪟</div>
            <div className="empty-title">Hi! I'm <span>Tariq AI</span><br />your Windows assistant.</div>
            <div className="empty-desc">
              Ask me anything about Windows — slow PC, WiFi problems,
              printer issues, error messages, updates, and more.
              I'll guide you step by step in plain English!
            </div>
            <div className="suggestions">
              {SUGGESTIONS.map(s => (
                <button key={s} className="suggestion" onClick={() => useSuggestion(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`msg ${msg.role === 'user' ? 'user' : 'ai'}`}>
            <div className={`avatar ${msg.role === 'user' ? 'user' : 'ai'}`}>
              {msg.role === 'user' ? 'You' : 'AI'}
            </div>
            <div className="bubble">
              {msg.role === 'user'
                ? msg.content
                : <ReactMarkdown>{msg.content}</ReactMarkdown>
              }
            </div>
          </div>
        ))}

        {loading && (
          <div className="msg ai">
            <div className="avatar ai">AI</div>
            <div className="thinking">
              <div className="dots">
                <div className="dot" />
                <div className="dot" />
                <div className="dot" />
              </div>
              Tariq is thinking...
            </div>
          </div>
        )}

        {messages.length > 0 && messages[messages.length - 1]?.usedSearch && (
          <div className="web-searched">🔍 searched the web for current info</div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="input-area">
        <div className="input-row">
          <div className="input-wrap">
            <textarea
              ref={textareaRef}
              placeholder="Describe your Windows problem..."
              value={input}
              onChange={e => { setInput(e.target.value); autoResize(e) }}
              onKeyDown={handleKey}
              rows={1}
            />
            <div className="input-footer">
              <span className="input-hint">↵ send · shift+↵ newline</span>
              <div className="toggles">
                <button
                  className={`toggle ${webSearch ? 'on' : ''}`}
                  onClick={() => setWebSearch(w => !w)}
                >
                  🔍 web search
                </button>
              </div>
            </div>
          </div>
          <button className="send-btn" onClick={sendMessage} disabled={loading}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5"
              strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}