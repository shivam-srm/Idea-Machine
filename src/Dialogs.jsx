import React, { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, Slate, History, Notes, Bin, X } from './Icons'
import { validateProviderSettings } from './provider'

export function Modal({ title, close, children, className }) {
  const ref = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <div className="between modal-head">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Library({ title, items, open, remove, close }) {
  const saved = title === 'Saved'
  const rows = items.filter((d) => (saved ? d.saved : d.history))
  const Empty = saved ? Bookmark : History
  return (
    <Modal title={title} close={close}>
      {!rows.length ? (
        <div className="empty">
          <Empty size={30} />
          <h3>{saved ? 'No saved ideas yet' : 'No history yet'}</h3>
          <p>
            {saved
              ? 'Use the bookmark on a draft to keep it here.'
              : 'New drafts will appear here after you generate ideas.'}
          </p>
        </div>
      ) : (
        <>
          <p>{saved ? 'Bookmarked drafts' : 'Your last 30 drafts'} in this browser</p>
          <ul className="entries">
            {rows.map((d) => {
              const Type = d.input.type === 'Song' ? Notes : Slate
              return (
                <li key={d.id}>
                  <button className="entry" onClick={() => open(d)}>
                    <Type size={19} />
                    <span>
                      {d.input.topic}
                      <small>
                        {d.input.type} · {d.input.tone} · {d.input.format}
                      </small>
                    </span>
                  </button>
                  <button
                    className="icon"
                    aria-label={saved ? 'Remove bookmark' : 'Remove from history'}
                    onClick={() => remove(d)}
                  >
                    {saved ? <Bookmark fill="currentColor" /> : <Bin />}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Modal>
  )
}

export function Editor({ draft, save, close }) {
  const [titles, setTitles] = useState(draft.titles)
  const [description, setDescription] = useState(draft.description)
  const [tags, setTags] = useState(draft.hashtags.join(' '))
  const [error, setError] = useState('')
  function submit(e) {
    e.preventDefault()
    const hashtags = tags
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : '#' + t))
    const trimmed = titles.map((t) => t.trim())
    if (
      !trimmed.every(Boolean) ||
      !description.trim() ||
      /[<>]/.test(trimmed.join('') + description)
    )
      return setError('Fill in each field and remove angle brackets.')
    if (
      !hashtags.length ||
      hashtags.length > 10 ||
      hashtags.some((t) => !/^#[\p{L}\p{M}\p{N}_]{1,60}$/u.test(t))
    )
      return setError('Add 1–10 hashtags using letters, numbers or underscores.')
    if (new Set(hashtags.map((t) => t.toLowerCase())).size !== hashtags.length)
      return setError('Remove duplicate hashtags.')
    save({ ...draft, titles: trimmed, description: description.trim(), hashtags })
  }
  return (
    <Modal title="Edit ideas" close={close}>
      <form className="editor" onSubmit={submit}>
        {titles.map((title, i) => (
          <label key={i}>
            Title {i + 1}
            <input
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitles(titles.map((s, j) => (i === j ? e.target.value : s)))}
            />
          </label>
        ))}
        <label>
          Description
          <textarea
            required
            rows={5}
            maxLength={4200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label>
          Hashtags
          <textarea
            required
            rows={2}
            maxLength={610}
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary">
          <Check size={19} /> Save changes
        </button>
      </form>
    </Modal>
  )
}

export function Help({ close }) {
  return (
    <Modal title="How it works" close={close}>
      <div className="guide">
        <h3>1. Describe your idea</h3>
        <p>
          Choose Song or Film. Add a genre, setting, mood or story, or try Surprise me. Pick your
          tone and video format.
        </p>
        <h3>2. Generate a draft</h3>
        <p>
          Press Generate ideas or Ctrl / ⌘ + Enter. The example stays visible until your new ideas
          are ready. The AI works from your text, so check any claims before publishing.
        </p>
        <h3>3. Make it yours</h3>
        <p>
          Use the pencil to edit. Copy a single title, description or hashtag, or copy the whole
          set. Choose Preview to try your thumbnail and copy a kit with just your preferred title.
          Bookmark drafts to keep them in Saved.
        </p>
        <p>
          History keeps your latest 30 drafts in this browser. Removing a draft from History leaves
          any bookmark intact.
        </p>
      </div>
    </Modal>
  )
}

export function ProviderSettings({ settings, apiKey, close, save }) {
  const [mode, setMode] = useState(settings.mode)
  const [serverUrl, setServerUrl] = useState(settings.serverUrl || '')
  const [endpoint, setEndpoint] = useState(settings.endpoint)
  const [model, setModel] = useState(settings.model)
  const [key, setKey] = useState(apiKey)
  const [error, setError] = useState('')

  function chooseMode(next) {
    setMode(next)
    if (next === 'local' && !endpoint) {
      setEndpoint('http://localhost:11434/v1/chat/completions')
      setModel('qwen2.5')
    } else if (next === 'custom' && !endpoint) {
      setEndpoint('https://api.openai.com/v1/chat/completions')
      setModel('gpt-4o-mini')
    }
  }

  function submit(e) {
    e.preventDefault()
    const problem = validateProviderSettings({ mode, serverUrl, endpoint, model })
    if (problem) return setError(problem)
    save({
      mode,
      serverUrl: serverUrl.trim(),
      endpoint: endpoint.trim(),
      model: model.trim(),
      apiKey: mode === 'server' ? '' : key,
    })
  }

  return (
    <Modal title="API settings" close={close}>
      <form className="editor provider-settings" onSubmit={submit}>
        <label>
          Generation provider
          <select value={mode} onChange={(e) => chooseMode(e.target.value)}>
            <option value="server">App server</option>
            <option value="custom">Custom API</option>
            <option value="local">Local API</option>
          </select>
        </label>
        {mode === 'server' && (
          <label>
            Backend URL (optional for same-origin hosting)
            <input
              type="url"
              autoComplete="url"
              value={serverUrl}
              placeholder="https://your-node-server.example"
              onChange={(e) => setServerUrl(e.target.value)}
            />
          </label>
        )}
        {mode !== 'server' && (
          <>
            <label>
              OpenAI-compatible endpoint
              <input
                type="url"
                required
                autoComplete="url"
                value={endpoint}
                placeholder={
                  mode === 'local'
                    ? 'http://localhost:11434/v1/chat/completions'
                    : 'https://api.example.com/v1/chat/completions'
                }
                onChange={(e) => setEndpoint(e.target.value)}
              />
            </label>
            <label>
              Model
              <input
                required
                value={model}
                placeholder={mode === 'local' ? 'qwen2.5' : 'gpt-4o-mini'}
                onChange={(e) => setModel(e.target.value)}
              />
            </label>
            <label>
              API key (optional for local APIs)
              <input
                type="password"
                autoComplete="off"
                spellCheck="false"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
            </label>
          </>
        )}
        <p className="provider-note">
          {mode === 'server'
            ? 'For GitHub Pages, enter your Node backend URL here. Configure its provider key on the server and allow this site in CORS_ORIGIN. GitHub Pages itself has no server.'
            : 'The browser sends your request and key directly to this endpoint. The key stays in memory only. The endpoint must allow browser CORS access. Local API example: Ollama at localhost:11434.'}
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary">
          <Check size={19} /> Save settings
        </button>
      </form>
    </Modal>
  )
}
