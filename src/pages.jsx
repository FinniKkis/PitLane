import { useCallback, useState } from 'react'
import { ArrowUpRight, ArrowLeftRight, ChevronRight } from 'lucide-react'
import { archive, fetchResults } from './api'
import { useRemote } from './hooks'
import { formatted, pad, matches } from './model'
import { teamStyle } from './teamColors'
import { SearchBox, Select, Modal, Status, Track, StarButton, Notes } from './ui'

function Empty({ children = 'Ничего не найдено. Измените условия поиска.' }) {
  return <p className="empty">{children}</p>
}

export function Roster({ page, data, open, prefs, change, year }) {
  const [query, search] = useState('')
  const [sort, order] = useState('pos')
  const [team, filter] = useState('')
  const fav = page === 'favorites'
  const personal = page === 'drivers'
  const list = fav
    ? [...data.drivers, ...data.teams].filter((d) => prefs.favorites.includes(d.id))
    : data[page]
  const rows = list
    .filter(
      (d) => (!team || d.teams?.includes(team)) && matches(query, d.name, d.full, d.team, d.code),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name, 'ru')
        : sort === 'wins'
          ? b.wins - a.wins
          : a.pos - b.pos,
    )
  if (fav && !list.length)
    return (
      <Empty>
        В этом сезоне нет избранных. Нажмите на звезду рядом с именем <a href="#drivers">пилота</a>{' '}
        или названием <a href="#teams">команды</a>.
      </Empty>
    )
  return (
    <>
      <div className="toolbar">
        <SearchBox label="Поиск по имени или команде" value={query} onChange={search} />
        {personal && (
          <Select label="Команда" value={team} onChange={filter}>
            <option value="">Все команды</option>
            {data.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        )}
        <Select label="Сортировка" value={sort} onChange={order}>
          <option value="pos">По позиции</option>
          <option value="wins">По победам</option>
          <option value="name">По алфавиту</option>
        </Select>
      </div>
      {!rows.length && <Empty />}
      <div className="grid">
        {rows.map((item) => (
          <div key={item.id} className="card rosterCard" style={teamStyle(year, item, team)}>
            <button className="cardBody" onClick={() => open({ item })}>
              <span className="eyebrow">Место {pad(item.pos)}</span>
              <b className="bigcode">{item.code || item.name.slice(0, 3).toUpperCase()}</b>
              <strong>{item.name}</strong>
              <small>{item.team || 'Кубок конструкторов'}</small>
              <span className="score">
                {item.points} очк. <span>Победы {item.wins}</span>
                <ArrowUpRight size={21} />
              </span>
            </button>
            <StarButton {...{ item, prefs, change }} />
          </div>
        ))}
      </div>
    </>
  )
}

export function Profile({ item, close, compare, prefs, change, year, data, open }) {
  const related = item.teams
    ? data.teams.filter((t) => item.teams.includes(t.id))
    : data.drivers.filter((d) => d.teams.includes(item.id))
  return (
    <Modal title={item.name} close={close}>
      <div className="eyebrow">
        {item.teams ? 'Личный зачёт' : 'Кубок конструкторов'} / {year}
      </div>
      <h2>
        {item.name} <StarButton {...{ item, prefs, change }} />
      </h2>
      {item.birth && (
        <p>
          {item.full} · {formatted(item.birth)}
        </p>
      )}
      <div className="metrics">
        {['Место', 'Очки', 'Победы'].map((label, i) => (
          <div key={label}>
            {label}
            <b>{[item.pos, item.points, item.wins][i]}</b>
          </div>
        ))}
      </div>
      <h3>{item.teams ? 'Команда' : 'Пилоты команды'}</h3>
      {related.map((d) => (
        <button key={d.id} className="related" onClick={() => open({ item: d })}>
          {d.name}
          <ChevronRight size={19} />
        </button>
      ))}
      {item.teams && (
        <button className="btn" onClick={() => compare(item)}>
          <ArrowLeftRight size={18} />
          Сравнить пилотов
        </button>
      )}
      <Notes key={item.id} noteId={year + '-' + item.id} {...{ prefs, change }} />
    </Modal>
  )
}

export function Calendar({ data, open }) {
  const [query, search] = useState('')
  const [month, setMonth] = useState('')
  const months = [...new Set(data.races.map((r) => r.date.slice(0, 7)))]
  const races = data.races.filter(
    (r) => r.date.startsWith(month) && matches(query, r.name, r.circuit, r.raceName),
  )
  return (
    <>
      <div className="toolbar">
        <SearchBox label="Поиск Гран-при или трассы" value={query} onChange={search} />
        <Select label="Месяц" value={month} onChange={setMonth}>
          <option value="">Все месяцы</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {new Date(m + '-01').toLocaleString('ru-RU', { month: 'long', timeZone: 'UTC' })}
            </option>
          ))}
        </Select>
      </div>
      {!races.length && <Empty />}
      <div className="grid">
        {races.map((race) => (
          <button key={race.round} className="card event" onClick={() => open({ race })}>
            <span className="eyebrow">
              Этап {pad(race.round)} <time>{formatted(race.date)}</time>
            </span>
            <Track race={race} />
            <strong>{race.name}</strong>
            <small>{race.circuit}</small>
            <ArrowUpRight className="corner" />
          </button>
        ))}
      </div>
    </>
  )
}

const emptyResults = []
export function Race({ race, year, close, open, data }) {
  const load = useCallback(() => fetchResults(year, race.round), [year, race.round])
  const remote = useRemote(load, archive[year].results[race.round] || emptyResults)
  return (
    <Modal title={race.name} close={close}>
      <div className="eyebrow">
        Этап {pad(race.round)} / {formatted(race.date)}
      </div>
      <h2>{race.name}</h2>
      <p>{race.circuit}</p>
      <Status remote={remote} />
      {remote.data.length > 0 && (
        <div className="tableBox">
          <table>
            <thead>
              <tr>
                {['Поз.', 'Пилот', 'Старт', 'Круги', 'Время / статус', 'Очки'].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {remote.data.map((r) => {
                const item = data.drivers.find((d) => d.id === r.id)
                return (
                  <tr key={r.id}>
                    <td>{r.place}</td>
                    <td>
                      {item ? <button onClick={() => open({ item })}>{r.name}</button> : r.name}
                      <small>{r.team}</small>
                    </td>
                    <td>{r.grid || '—'}</td>
                    <td>{r.laps}</td>
                    <td>{r.time}</td>
                    <td>{r.points}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  )
}
