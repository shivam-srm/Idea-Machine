import React, { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Lines,
  Wave,
  Bookmark,
  Check,
  ChevronDown,
  HelpMark,
  Slate,
  Copy,
  Frame,
  Hash,
  History,
  Notes,
  Pencil,
  Shuffle,
  Faders,
  Tape,
  Headline,
  Sparkles,
  StudioMark,
  X,
} from './Icons'
import { Preview } from './Preview'
import { useClipping } from './useClipping'
import { requestIdeas } from './request'
import { Editor, Help, Library, Modal, ProviderSettings } from './Dialogs'
import { sample, filmSample, suggestions, readLibrary, storageKey, fullText } from './content'
import { formats, tones, limit, nvidiaQwen } from '../shared'
import { readProviderSettings, saveProviderSettings } from './provider'
import './styles.css'
import './motion.css'

const newId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
const shortcut = navigator.platform.startsWith('Mac') ? '⌘' : 'Ctrl'

function Select({ label, options, icon: Icon, value, change }) {
  return (
    <label className="field">
      {label}
      <span className="select">
        <Icon size={18} />
        <select
          aria-label={label}
          name={label}
          value={value}
          onChange={(e) => change(e.target.value)}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown size={17} />
      </span>
    </label>
  )
}

function Brief({ input, update, choose, submit, busy, error, cancel, settings }) {
  const { type, topic, tone, format } = input
  const field = useRef()
  const topicError = !!error && !/[\p{L}\p{N}]/u.test(topic)
  function surprise() {
    const choices = suggestions[type].filter((s) => s !== topic)
    update({ topic: choices[Math.floor(Math.random() * choices.length)] })
  }
  return (
    <form className="card brief" onSubmit={submit}>
      <div className="panel-head">
        <h2>
          <Faders />
          Creative brief
        </h2>
      </div>
      <fieldset disabled={!!busy}>
        <div className="field">
          <span id="type-label">Content type</span>
          <div className="types" role="group" aria-labelledby="type-label" data-type={type}>
            {['Song', 'Film'].map((t) => (
              <button type="button" key={t} aria-pressed={type === t} onClick={() => choose(t)}>
                {t === 'Song' ? <Notes /> : <Slate />}
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <div className="between">
            <label htmlFor="topic">{type} topic</label>
            <button type="button" className="random" onClick={surprise}>
              <Shuffle size={15} />
              Surprise me
            </button>
          </div>
          <div className="topic">
            <textarea
              id="topic"
              name="topic"
              aria-invalid={topicError}
              aria-describedby={topicError ? 'brief-error' : undefined}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              ref={field}
              value={topic}
              maxLength={limit}
              rows={3}
              placeholder={
                type === 'Song'
                  ? 'Describe the song, genre, or mood…'
                  : 'Describe a film, scene, review, or story…'
              }
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  e.target.form.requestSubmit()
                }
              }}
              onChange={(e) => update({ topic: e.target.value })}
            />
            <div className="between">
              {topic && (
                <button
                  className="clear"
                  type="button"
                  aria-label="Clear topic"
                  onClick={() => {
                    update({ topic: '' })
                    field.current.focus()
                  }}
                >
                  <X size={15} />
                </button>
              )}
              <small>
                {topic.length}/{limit}
              </small>
            </div>
          </div>
        </div>
        <Select
          label="Tone"
          icon={Wave}
          options={tones}
          value={tone}
          change={(tone) => update({ tone })}
        />
        <Select
          label="Video format"
          icon={Frame}
          options={formats[type]}
          value={format}
          change={(format) => update({ format })}
        />
      </fieldset>
      {error && (
        <div role="alert" id="brief-error">
          {error}
          {!topicError && (
            <button type="button" onClick={settings}>
              Open API settings
            </button>
          )}
        </div>
      )}
      {busy ? (
        <button key="cancel" type="button" className="primary cancel" onClick={cancel}>
          <X size={18} />
          Cancel generation
        </button>
      ) : (
        <button key="submit" className="primary" type="submit">
          <Sparkles size={20} />
          Generate ideas
          <kbd aria-hidden="true">{shortcut} ↵</kbd>
        </button>
      )}
    </form>
  )
}

function Description({ text }) {
  const [expanded, setExpanded] = useState(false)
  const [paragraph, clipped] = useClipping(text)
  return (
    <>
      <p ref={paragraph} dir="auto" id="description" className={expanded ? '' : 'excerpt'}>
        {text}
      </p>
      {(clipped || expanded) && (
        <button
          aria-controls="description"
          aria-expanded={expanded}
          className="read-more"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show less' : 'Read full description'}
          <ChevronDown size={16} />
        </button>
      )}
    </>
  )
}

function Ideas({ draft, copy, busy, save, edit, section, preview, notice }) {
  const { titles, description, hashtags, saved, source } = draft
  function copyIcon(value, label) {
    return (
      <button
        className="icon"
        title={'Copy ' + label}
        aria-label={'Copy ' + label}
        onClick={() => copy(value, label)}
      >
        {notice === 'Copied ' + label ? <Check className="copied" /> : <Copy />}
      </button>
    )
  }
  const bookmark = saved ? 'Remove from saved' : 'Save ideas'
  return (
    <section
      className="card ideas"
      data-example={source === 'Example'}
      ref={section}
      aria-label="Your upload kit"
      tabIndex={-1}
    >
      <div className="between panel-head">
        <h2>
          <Tape />
          Your upload kit
        </h2>
        <div className="actions">
          <button
            className="icon"
            disabled={!!busy}
            onClick={edit}
            aria-label="Edit ideas"
            title="Edit ideas"
          >
            <Pencil />
          </button>
          <button
            className="icon"
            onClick={save}
            aria-label={bookmark}
            title={bookmark}
            aria-pressed={!!saved}
          >
            <Bookmark fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button className="copy-all" onClick={() => copy(fullText(draft), 'all ideas')}>
            {notice === 'Copied all ideas' ? <Check size={15} /> : <Copy size={15} />}
            Copy all
          </button>
        </div>
      </div>
      {busy && (
        <div role="status" className="progress">
          <span>
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <strong key={busy}>{busy}</strong>
        </div>
      )}
      <React.Fragment key={draft.id}>
        <div className="result-block">
          <div className="line">
            <h3>
              <Headline />
              Title ideas
            </h3>
            <span className="badge">{source}</span>
            <button className="open-preview" disabled={!!busy} onClick={() => preview(0)}>
              <Frame size={17} />
              Preview
            </button>
          </div>
          <ol>
            {titles.map((title, i) => (
              <li key={i}>
                <button
                  className="title-preview"
                  disabled={!!busy}
                  aria-label={'Preview title ' + (i + 1) + ': ' + title}
                  title="Preview this title on YouTube"
                  onClick={() => preview(i)}
                >
                  <span className="num" aria-hidden="true">
                    <span>0{i + 1}</span>
                    <Frame size={19} />
                  </span>
                  <span dir="auto">{title}</span>
                </button>
                {copyIcon(title, 'title ' + (i + 1))}
              </li>
            ))}
          </ol>
        </div>
        <div className="result-block">
          <div className="between">
            <h3>
              <Lines />
              Description
            </h3>
            {copyIcon(description, 'description')}
          </div>
          <Description key={description} text={description} />
        </div>
        <div className="result-block">
          <div className="between">
            <h3>
              <Hash />
              Hashtags
            </h3>
            {copyIcon(hashtags.join(' '), 'hashtags')}
          </div>
          <div className="tags">
            {hashtags.map((tag) => (
              <button key={tag} title={'Copy ' + tag} onClick={() => copy(tag, tag)}>
                {tag}
              </button>
            ))}
          </div>
        </div>
      </React.Fragment>
    </section>
  )
}

function App() {
  const [items, setItems] = useState(readLibrary)
  const library = useRef(items)
  const [input, setInput] = useState(sample.input)
  const [draft, setDraft] = useState(items.find((d) => d.id === 'sample') || sample)
  const sessions = useRef({})
  const [modal, setModal] = useState(() =>
    ['#custom-api', '#nvidia'].includes(location.hash) ? location.hash.slice(1) : '',
  )
  const [provider, setProvider] = useState(readProviderSettings)
  const [apiKey, setApiKey] = useState('')
  const [previewIndex, setPreviewIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const timer = useRef(),
    request = useRef(),
    section = useRef()
  function toast(message) {
    clearTimeout(timer.current)
    setNotice(message)
    timer.current = setTimeout(() => setNotice(''), 2600)
  }
  function store(next) {
    let count = 0
    const list = next
      .map((d) => (d.history && ++count > 30 ? { ...d, history: false } : d))
      .filter((d) => d.saved || d.history)
    library.current = list
    setItems(list)
    try {
      localStorage.setItem(storageKey, JSON.stringify(list))
    } catch {
      toast('Browser storage unavailable. Changes last until reload.')
    }
  }
  function modify(d) {
    if (d.id === draft.id) setDraft(d)
    const session = sessions.current[d.input.type]
    if (session?.draft.id === d.id) session.draft = d
    store(
      items.some((i) => i.id === d.id) ? items.map((i) => (i.id === d.id ? d : i)) : [d, ...items],
    )
  }
  function choose(type) {
    if (type === input.type) return
    sessions.current[input.type] = { input, draft }
    const example = type === 'Film' ? filmSample : sample
    const previous = sessions.current[type]
    setInput(previous?.input ?? example.input)
    setDraft(previous?.draft ?? items.find((d) => d.id === example.id) ?? example)
    setError('')
    setNotice('')
  }
  function close() {
    if (modal === 'custom-api' || modal === 'nvidia')
      history.replaceState(null, '', location.pathname + location.search)
    setModal('')
  }
  function show(d) {
    if (input.type !== d.input.type) sessions.current[input.type] = { input, draft }
    setDraft(d)
    setInput(d.input)
    setError('')
    close()
    if (matchMedia('(max-width: 850px)').matches)
      requestAnimationFrame(() => {
        section.current.focus({ preventScroll: true })
        section.current.scrollIntoView({ block: 'start' })
      })
  }
  async function submit(e) {
    e.preventDefault()
    if (request.current) return
    if (!/[\p{L}\p{N}]/u.test(input.topic)) {
      setError('Enter a topic or use Surprise me for inspiration.')
      document.querySelector('#topic').focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    setError('')
    setBusy('Preparing your draft…')
    try {
      const data = await requestIdeas(input, controller.signal, setBusy, provider, apiKey)
      if (controller.signal.aborted) return
      if (data.needsProvider) {
        setModal('connect')
        return
      }
      if (data.error) {
        setError(data.error)
        return
      }
      const d = { ...data, input, id: newId(), history: true }
      show(d)
      toast('New ideas ready')
      store([d, ...library.current])
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          (provider.mode !== 'server' || provider.serverUrl) && error instanceof Error
            ? error.message
            : 'Generation interrupted. Check your connection and try again.',
        )
    } finally {
      request.current = null
      setBusy(false)
    }
  }
  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const el = document.createElement('textarea')
      el.value = value
      const dialog = document.querySelector('dialog[open]')
      ;(dialog || document.body).append(el)
      el.select()
      const ok = document.execCommand('copy')
      el.remove()
      if (!ok) return toast('Clipboard unavailable. Select the text to copy it.')
    }
    toast('Copied ' + label)
  }
  return (
    <div className="studio" data-mode={input.type}>
      <a className="skip" href="#topic">
        Skip to creative brief
      </a>
      <header>
        <nav className="wrap between">
          <div className="brand" translate="no">
            <StudioMark key={input.type} playing={!!busy} />
            Idea Machine
          </div>
          <div className="nav-links">
            <button aria-label="History" title="History" onClick={() => setModal('History')}>
              <History />
              <span>History</span>
            </button>
            <button aria-label="Saved" title="Saved" onClick={() => setModal('Saved')}>
              <Bookmark />
              <span>Saved</span>
            </button>
            <span className="divider" />
            <button
              className="api-button"
              aria-label="API settings"
              title="API settings"
              onClick={() => setModal('settings')}
            >
              <Faders />
              <span>API settings</span>
            </button>
            <button aria-label="How it works" title="How it works" onClick={() => setModal('help')}>
              <HelpMark />
            </button>
          </div>
        </nav>
      </header>
      <main className="wrap">
        <div className="hero">
          <div className="art" aria-hidden="true" data-playing={!!busy}>
            <div className="cover" data-type={input.type}>
              <img
                className="song-art"
                src={`${import.meta.env.BASE_URL}studio.png`}
                width="2172"
                height="724"
                alt=""
                fetchPriority="high"
              />
              <img
                className="film-art"
                src={`${import.meta.env.BASE_URL}film.png`}
                width="2172"
                height="724"
                alt=""
                fetchPriority="low"
              />
              <i className="glint" />
              <i className="glint" />
              <i className="glint" />
            </div>
          </div>
          <div className="hero-text">
            <h1>
              YouTube Idea <em>Generator</em>
            </h1>
            <p>
              Turn a song or film idea into three titles, a description, and hashtags for your next
              upload.
            </p>
          </div>
        </div>
        <div className="workspace">
          <Brief
            input={input}
            busy={busy}
            error={error}
            choose={choose}
            settings={() =>
              setModal(
                provider.mode === 'server' && !provider.serverUrl ? 'custom-api' : 'settings',
              )
            }
            update={(patch) => {
              setInput({ ...input, ...patch })
              setError('')
            }}
            submit={submit}
            cancel={() => request.current?.abort()}
          />
          <Ideas
            section={section}
            draft={draft}
            busy={busy}
            copy={copy}
            notice={notice}
            preview={(index) => {
              setPreviewIndex(index)
              setModal('preview')
            }}
            edit={() => setModal('edit')}
            save={() => {
              toast(draft.saved ? 'Removed from Saved' : 'Added to Saved')
              modify({ ...draft, saved: !draft.saved })
            }}
          />
        </div>
      </main>
      <footer className="wrap">
        <Wave size={17} />{' '}
        <span>
          Developed by <strong>Creative Mindset</strong>
        </span>
      </footer>
      {modal === 'preview' && (
        <Preview draft={draft} initialIndex={previewIndex} close={close} copy={copy} />
      )}
      {modal === 'connect' && (
        <Modal title="Connect an AI provider" close={close} className="connect">
          <p>
            Choose a provider to generate ideas from your brief. Your topic and settings will stay
            here while you connect.
          </p>
          <button className="primary" onClick={() => setModal('custom-api')}>
            <Faders size={18} /> Open API settings
          </button>
          <button
            className="try-preview"
            onClick={() => {
              setPreviewIndex(0)
              setModal('preview')
            }}
          >
            <Frame size={18} />
            {draft.source === 'Example'
              ? 'Preview the example without a key'
              : 'Preview current draft'}
          </button>
        </Modal>
      )}
      {modal === 'help' && <Help close={close} />}
      {['settings', 'custom-api', 'nvidia'].includes(modal) && (
        <ProviderSettings
          settings={
            modal === 'nvidia'
              ? { ...nvidiaQwen, mode: 'custom', serverUrl: provider.serverUrl }
              : provider
          }
          initialMode={modal === 'settings' ? provider.mode : 'custom'}
          apiKey={modal === 'nvidia' ? '' : apiKey}
          close={close}
          save={(next) => {
            const { apiKey: key, ...settings } = next
            setProvider(settings)
            setApiKey(key)
            setError('')
            close()
            if (!saveProviderSettings(settings))
              toast('Storage unavailable. Settings last until reload.')
            else toast('API settings saved')
          }}
        />
      )}
      {modal === 'edit' && (
        <Editor
          draft={draft}
          close={close}
          save={(d) => {
            if (d.source === 'Example') {
              const edited = { ...d, source: 'Edited', id: newId(), history: true, saved: false }
              setDraft(edited)
              store([edited, ...items])
            } else modify(d)
            close()
          }}
        />
      )}
      {['History', 'Saved'].includes(modal) && (
        <Library
          title={modal}
          items={items}
          close={close}
          open={(d) => {
            if (busy) request.current.abort()
            show(d)
          }}
          remove={(d) => modify({ ...d, [modal === 'Saved' ? 'saved' : 'history']: false })}
          restore={modify}
        />
      )}
      <div role="status" className={'notice' + (notice ? ' visible' : '')}>
        {notice && (
          <>
            <Check size={17} />
            {notice}
          </>
        )}
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
