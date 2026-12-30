import React, { useLayoutEffect, useRef, useState } from 'react'
import { Bookmark, Check, Slate, History, Notes, Bin, X } from './Icons'
import { isLocalApp, normalizeCustomProvider, validateProviderSettings } from './provider'
import { isNvidiaQwen, nvidiaQwen } from '../shared'
import { apiEndpoint, apiFormats, authTypes, detectFormat, needsModel } from '../api'

const openRouterFree = {
  endpoint: 'https://openrouter.ai/api/v1/chat/completions',
  model: 'openrouter/free',
}

export function Modal({ title, close, children, className }) {
  const ref = useRef()
  useLayoutEffect(() => {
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

export function Library({ title, items, open, remove, restore, close }) {
  const saved = title === 'Saved'
  const [removed, setRemoved] = useState(null)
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
                    onClick={() => {
                      setRemoved(d)
                      remove(d)
                    }}
                  >
                    {saved ? <Bookmark fill="currentColor" /> : <Bin />}
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {removed && (
        <div className="between undo" role="status">
          Removed from {title}
          <button
            onClick={() => {
              restore(removed)
              setRemoved(null)
            }}
          >
            Undo
          </button>
        </div>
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
              name={'title-' + i}
              autoComplete="off"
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
            name="description"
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
            name="hashtags"
            spellCheck={false}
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
          set. Select a title to preview it with your thumbnail and copy a kit with just that title.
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

export function ProviderSettings({ settings, initialMode = settings.mode, apiKey, close, save }) {
  const [mode, setMode] = useState(initialMode)
  const [serverUrl, setServerUrl] = useState(settings.serverUrl || '')
  const [providers, setProviders] = useState(() => ({
    custom:
      settings.mode === 'custom'
        ? settings
        : {
            endpoint: 'https://api.openai.com/v1/chat/completions',
            model: 'gpt-4o-mini',
          },
    local:
      settings.mode === 'local'
        ? settings
        : {
            endpoint: 'http://localhost:11434/v1/chat/completions',
            model: 'qwen2.5',
          },
  }))
  const { endpoint = '', model = '', format = 'auto', auth = 'auto' } = providers[mode] ?? {}
  const kind = detectFormat(endpoint, format)
  const showModel = needsModel(endpoint, kind)
  const requestUrl = URL.parse(endpoint) && apiEndpoint(endpoint, kind, model.trim())
  const nvidia = mode === 'custom' && isNvidiaQwen(endpoint.trim(), model.trim())
  const openRouter = mode === 'custom' && endpoint.trim() === openRouterFree.endpoint
  const [key, setKey] = useState(initialMode === settings.mode ? apiKey : '')
  const [error, setError] = useState('')

  function chooseMode(next) {
    setMode(next)
    setKey('')
    setError('')
  }

  function updateProvider(patch) {
    if ('endpoint' in patch && patch.endpoint !== endpoint) setKey('')
    setProviders({ ...providers, [mode]: { ...providers[mode], ...patch } })
    setError('')
  }

  function applyPreset(preset) {
    if (mode !== 'custom' || endpoint !== preset.endpoint) setKey('')
    setMode('custom')
    setProviders({ ...providers, custom: { ...preset, format: 'auto', auth: 'auto' } })
    setError('')
  }

  function recognizeEndpoint() {
    if (mode !== 'custom') return
    const next = normalizeCustomProvider({ endpoint, model, format })
    if (next.endpoint !== endpoint || next.model !== model) updateProvider(next)
  }

  function submit(e) {
    e.preventDefault()
    const problem = validateProviderSettings({ mode, serverUrl, endpoint, model, format, auth })
    if (problem) return setError(problem)
    const token = key.trim().replace(/^Bearer\s+/i, '')
    if (nvidia && !token) return setError('Enter your NVIDIA API key.')
    if (mode !== 'server' && /[^!-~]/.test(token))
      return setError('Check the API key for spaces or invalid characters.')
    save({
      mode,
      serverUrl: mode === 'server' ? serverUrl.trim() : settings.serverUrl,
      endpoint: endpoint.trim(),
      model: showModel ? model.trim() : '',
      format,
      auth,
      apiKey: mode === 'server' ? '' : token,
    })
  }

  return (
    <Modal title="API settings" close={close} className="api-dialog">
      <form className="editor provider-settings" onSubmit={submit}>
        <div className="presets" role="group" aria-label="Quick setup">
          <span>Quick setup</span>
          <button
            type="button"
            aria-pressed={openRouter && model === openRouterFree.model}
            onClick={() => applyPreset(openRouterFree)}
          >
            OpenRouter Free
          </button>
          {isLocalApp() && (
            <button type="button" aria-pressed={nvidia} onClick={() => applyPreset(nvidiaQwen)}>
              NVIDIA Qwen
            </button>
          )}
        </div>
        <label>
          Generation provider
          <select name="provider" value={mode} onChange={(e) => chooseMode(e.target.value)}>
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
              name="backend"
              spellCheck={false}
              autoComplete="url"
              value={serverUrl}
              placeholder="https://your-node-server.example"
              onChange={(e) => setServerUrl(e.target.value)}
            />
          </label>
        )}
        {mode !== 'server' && (
          <>
            <div className="api-options">
              <label>
                API format
                <select
                  name="format"
                  value={format}
                  onChange={(e) => updateProvider({ format: e.target.value })}
                >
                  {Object.entries(apiFormats).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Key header
                <select
                  name="auth"
                  value={auth}
                  onChange={(e) => updateProvider({ auth: e.target.value })}
                >
                  {Object.entries(authTypes).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              API endpoint
              <input
                type="url"
                name="endpoint"
                required
                spellCheck={false}
                maxLength={2048}
                autoComplete="url"
                value={endpoint}
                placeholder={
                  mode === 'local'
                    ? 'http://localhost:11434/v1/chat/completions'
                    : 'https://api.example.com/v1/chat/completions'
                }
                onChange={(e) => updateProvider({ endpoint: e.target.value })}
                onBlur={recognizeEndpoint}
              />
            </label>
            {requestUrl && requestUrl !== endpoint && !/[?#@]/.test(endpoint) && (
              <small className="request-url">Requests go to {requestUrl}</small>
            )}
            {showModel && (
              <label>
                Model
                <input
                  required
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={256}
                  name="model"
                  value={model}
                  placeholder={mode === 'local' ? 'qwen2.5' : 'gpt-4o-mini'}
                  onChange={(e) => updateProvider({ model: e.target.value })}
                  onBlur={recognizeEndpoint}
                />
              </label>
            )}
            <label>
              {nvidia ? 'NVIDIA API key' : 'API key (if required)'}
              <input
                type="password"
                name="api-key"
                autoComplete="off"
                placeholder={
                  openRouter ? 'Paste your OpenRouter key…' : nvidia ? 'Paste your NVIDIA key…' : ''
                }
                spellCheck="false"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
            </label>
          </>
        )}
        <p className="provider-note">
          {mode === 'server' ? (
            'Leave the URL blank to use this app’s server. To use your own key, choose Custom API or a quick setup above.'
          ) : (
            <>
              {openRouter && (
                <>
                  <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noreferrer">
                    Get an OpenRouter key ↗
                  </a>{' '}
                </>
              )}
              {mode === 'custom' && isLocalApp()
                ? 'Your local server forwards the brief and key to this provider.'
                : 'Your browser contacts the provider directly. It must allow CORS.'}{' '}
              Reloading clears the key.
            </>
          )}
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary">
          <Check size={19} /> Save settings
        </button>
      </form>
    </Modal>
  )
}
