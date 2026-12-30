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
  Record,
  X,
} from './Icons'
import { Preview } from './Preview'
import { requestIdeas } from './request'
import { Editor, Help, Library, ProviderSettings } from './Dialogs'
import { sample, filmSample, suggestions, readLibrary, storageKey, fullText } from './content'
import { formats, tones, limit } from '../shared'
import { readProviderSettings, saveProviderSettings } from './provider'
import './styles.css'
import './motion.css'

const newId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')

function Select({ label, options, icon: Icon, value, change }) {
  return (
    <label className="field">
      {label}
      <span className="select">
        <Icon size={18} />
        <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown size={17} />
      </span>
    </label>
  )
}

function Brief({ input, update, submit, busy, error, cancel }) {
  const { type, topic, tone, format } = input
  const field = useRef()
  const previous = useRef({})
  function choose(next) {
    if (type === next) return
    previous.current[type] = topic
    update({
      type: next,
      topic: previous.current[next] ?? (next === 'Film' ? filmSample : sample).input.topic,
      format: 'Auto',
    })
  }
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
          <div className="types" role="group" aria-labelledby="type-label">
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
      {error && <p role="alert">{error}</p>}
      {busy ? (
        <button key="cancel" type="button" className="primary cancel" onClick={cancel}>
          <X size={18} />
          Cancel generation
        </button>
      ) : (
        <button key="submit" className="primary" type="submit">
          <Record size={20} />
          Generate ideas
        </button>
      )}
    </form>
  )
}

function Ideas({ draft, copy, busy, save, edit, section, preview }) {
  const { titles, description, hashtags, saved, source } = draft
  function copyIcon(value, label) {
    return (
      <button
        className="icon"
        title={'Copy ' + label}
        aria-label={'Copy ' + label}
        onClick={() => copy(value, label)}
      >
        <Copy />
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
            <Copy size={15} />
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
            <button className="open-preview" disabled={!!busy} onClick={preview}>
              <Frame size={17} />
              Preview
            </button>
          </div>
          <ol>
            {titles.map((title, i) => (
              <li key={i}>
                <span className="num">0{i + 1}</span>
                <span dir="auto">{title}</span>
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
          <p dir="auto">{description}</p>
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
  const [modal, setModal] = useState('')
  const [provider, setProvider] = useState(readProviderSettings)
  const [apiKey, setApiKey] = useState('')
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
    store(
      items.some((i) => i.id === d.id) ? items.map((i) => (i.id === d.id ? d : i)) : [d, ...items],
    )
  }
  function close() {
    setModal('')
  }
  function show(d) {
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
      if (data.error) {
        setError(data.error)
        return
      }
      if (controller.signal.aborted) return
      const d = { ...data, input, id: newId(), history: true }
      show(d)
      store([d, ...library.current])
      toast('New ideas ready')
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
    <>
      <header>
        <nav className="wrap between">
          <div className="brand">
            <img src={`${import.meta.env.BASE_URL}mark.svg`} alt="" />
            Idea Machine
          </div>
          <div className="nav-links">
            <button aria-label="History" onClick={() => setModal('History')}>
              <History />
              <span>History</span>
            </button>
            <button aria-label="Saved" onClick={() => setModal('Saved')}>
              <Bookmark />
              <span>Saved</span>
            </button>
            <button aria-label="API settings" onClick={() => setModal('settings')}>
              <Faders />
              <span>API</span>
            </button>
            <span className="divider" />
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
                alt=""
                fetchPriority="high"
              />
              <img
                className="film-art"
                src={`${import.meta.env.BASE_URL}film.png`}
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
              Turn a song or film topic into three YouTube titles, a description, and hashtags with
              AI.
            </p>
          </div>
        </div>
        <div className="workspace">
          <Brief
            input={input}
            busy={busy}
            error={error}
            update={(patch) => {
              if (patch.type && draft.source === 'Example') {
                const example = patch.type === 'Film' ? filmSample : sample
                setDraft(items.find((d) => d.id === example.id) || example)
              }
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
            preview={() => setModal('preview')}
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
      {modal === 'preview' && <Preview draft={draft} close={close} copy={copy} />}
      {modal === 'help' && <Help close={close} />}
      {modal === 'settings' && (
        <ProviderSettings
          settings={provider}
          apiKey={apiKey}
          close={close}
          save={(next) => {
            const { apiKey: key, ...settings } = next
            setProvider(settings)
            setApiKey(key)
            close()
            if (!saveProviderSettings(settings))
              toast('Settings will be remembered only until this tab closes.')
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
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
