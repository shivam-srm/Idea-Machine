import React, { useState, useRef, useEffect } from 'react'
import { Modal } from './Dialogs'
import { useClipping } from './useClipping'
import { Check, Copy, Picture, X } from './Icons'
import './preview.css'

export function Preview({ draft, initialIndex = 0, close, copy }) {
  const [index, setIndex] = useState(initialIndex)
  const [image, setImage] = useState('')
  const [error, setError] = useState('')
  const file = useRef()
  const title = draft.titles[index]
  const [headline, clipped] = useClipping(title)
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image)
    },
    [image],
  )

  function selectImage(event) {
    const upload = event.target.files?.[0]
    if (!upload) return
    event.target.value = ''
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(upload.type) ||
      upload.size > 8 * 1024 * 1024
    ) {
      setError('Choose a JPG, PNG or WebP image up to 8 MB.')
      return
    }
    setError('')
    setImage(URL.createObjectURL(upload))
  }
  return (
    <Modal className="preview" title="YouTube preview" close={close}>
      <div className="comparison">
        <div className="mock">
          <div className="phone">
            <div className="feed">
              <div className="thumbnail">
                {image ? (
                  <img
                    src={image}
                    alt="Your thumbnail"
                    onError={() => {
                      setImage('')
                      setError('Could not read this image. Try another thumbnail.')
                    }}
                  />
                ) : (
                  <img
                    className="placeholder"
                    src={
                      import.meta.env.BASE_URL +
                      (draft.input.type === 'Song' ? 'studio.png' : 'film.png')
                    }
                    alt="Example thumbnail"
                  />
                )}
              </div>
              <div className="video-info">
                <img src={`${import.meta.env.BASE_URL}mark.svg`} width="34" height="34" alt="" />
                <div>
                  <strong ref={headline} key={index} dir="auto">
                    {title}
                  </strong>
                  <small>Creative Mindset</small>
                </div>
              </div>
            </div>
          </div>
          <div className="image-actions">
            <input
              hidden
              type="file"
              ref={file}
              onChange={selectImage}
              accept="image/png,image/jpeg,image/webp"
            />
            <button className="choose-image" onClick={() => file.current.click()}>
              <Picture size={18} />
              {image ? 'Change thumbnail' : 'Try your thumbnail'}
            </button>
            {image && (
              <button
                className="icon"
                aria-label="Remove thumbnail"
                onClick={() => {
                  setImage('')
                  setError('')
                }}
              >
                <X />
              </button>
            )}
          </div>
          <small className="privacy">Stays on this device until you close the preview.</small>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="options">
          <h3>Which title would you tap?</h3>
          <p className="fit-note" role="status" data-clipped={clipped}>
            {clipped
              ? 'The ending is cut off in this preview.'
              : 'The full title fits in this preview.'}
          </p>
          <fieldset>
            <legend>Choose a title</legend>
            {draft.titles.map((item, i) => (
              <label key={i} className={index === i ? 'picked' : ''}>
                <input
                  type="radio"
                  name="title"
                  checked={index === i}
                  onChange={() => setIndex(i)}
                />
                <span>
                  {item}
                  <small>{item.length} / 100 characters</small>
                </span>
                {index === i && <Check size={17} />}
              </label>
            ))}
          </fieldset>
          <div className="copy-selection">
            <button
              className="primary"
              onClick={async () => {
                await copy(
                  [title, draft.description, draft.hashtags.join(' ')].join('\n\n'),
                  'upload kit',
                )
                close()
              }}
            >
              <Copy size={18} />
              Copy selected kit
            </button>
            <small>One full title, the description, and hashtags</small>
          </div>
        </div>
      </div>
    </Modal>
  )
}
