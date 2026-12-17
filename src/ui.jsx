import { useEffect, useRef, useState } from 'react'
import { Star, Search, X, RefreshCw, ChevronDown } from 'lucide-react'
import paths from './tracks.json'
import { validateNote } from './model'

export function StarButton({ item, prefs, change }) {
  const active = prefs.favorites.includes(item.id)
  function toggle() {
    const favorites = active
      ? prefs.favorites.filter((id) => id !== item.id)
      : [...prefs.favorites, item.id]
    change({ favorites })
  }
  const label = (active ? 'Убрать из избранного - ' : 'В избранное - ') + item.name
  return (
    <button
      className="icon star"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={toggle}
    >
      <Star size={19} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}

export function Track({ race }) {
  const path = paths[race.id]
  if (!path) return null
  const [x, y] = path.split(' ')[0].split(',')
  return (
    <svg className="track" viewBox="0 0 200 110" aria-label={'Схема ' + race.circuit} role="img">
      <polygon
        points={path}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="3.3"
      />
      <circle cx={x} cy={y} r="5" fill="var(--mint)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

export function SearchBox({ value, onChange, label }) {
  return (
    <label className="field search">
      <Search size={19} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export function Select({ label, value, onChange, children }) {
  return (
    <label className="field select">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}

export function Status({ remote }) {
  const messages = {
    loading: 'Загружаем данные…',
    limit: 'Лимит запросов API исчерпан.',
    error: 'API недоступен.',
    empty: 'API не вернул данные.',
  }
  if (remote.status === 'ready') return null
  return (
    <div className="status" role="status">
      {messages[remote.status]}
      {remote.status !== 'loading' && (
        <>
          {remote.data?.races || remote.data?.length ? ' Показана копия от 17.12.2026.' : ''}
          <button onClick={remote.retry}>
            <RefreshCw size={14} />
            Повторить
          </button>
        </>
      )}
    </div>
  )
}

export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <article>
        <button className="icon close" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
        {children}
      </article>
    </dialog>
  )
}

export function Notes({ noteId, prefs, change }) {
  const note = prefs.notes[noteId] || ''
  const [edit, setEdit] = useState(!note)
  const [draft, setDraft] = useState(note)
  const [error, setError] = useState('')
  function submit(e) {
    e.preventDefault()
    const issue = validateNote(draft)
    if (issue) return setError(issue)
    change({ notes: { ...prefs.notes, [noteId]: draft.trim() } })
    setEdit(false)
  }
  function remove() {
    const notes = { ...prefs.notes }
    delete notes[noteId]
    change({ notes })
    setDraft('')
    setEdit(true)
  }
  return (
    <section className="notes">
      <h3>Моя заметка</h3>
      {edit ? (
        <form onSubmit={submit}>
          <textarea
            aria-label="Моя заметка"
            value={draft}
            placeholder="Что запомнилось в этом сезоне?"
            onChange={(e) => {
              setDraft(e.target.value)
              setError('')
            }}
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="btn">Сохранить</button>
            {note && (
              <button
                type="button"
                onClick={() => {
                  setDraft(note)
                  setEdit(false)
                  setError('')
                }}
              >
                Отмена
              </button>
            )}
            <small>{draft.length} / 300</small>
          </div>
        </form>
      ) : (
        <>
          <p>{note}</p>
          <div className="actions">
            <button onClick={() => setEdit(true)}>Изменить</button>
            <button onClick={remove}>Удалить</button>
          </div>
        </>
      )}
    </section>
  )
}
