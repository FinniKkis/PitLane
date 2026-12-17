import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { archive } from './api'
import { Select } from './ui'
import { pad } from './model'

function History({ year, pair, open }) {
  const { races, results } = archive[year]
  const [index, highlight] = useState(races.length - 1)
  const x = (i) => 34 + (i * 920) / (races.length - 1)
  const y = (pos) => 16 + (pos - 1) * 10
  const lines = pair.map((d) =>
    races.map((r) => {
      const row = results[r.round]?.find((a) => a.id === d.id)
      return row && /^\d+$/.test(row.place) ? row.pos : null
    }),
  )
  return (
    <section className="history">
      <h2>Позиции на финише</h2>
      <p>
        Основные гонки   Архив от 17.12.2026   Пропуск означает отсутствие места в классификации.
      </p>
      <div className="plot">
        <svg
          viewBox="0 0 980 264"
          role="img"
          aria-label="Финишные места по этапам, первое место сверху"
        >
          {[1, 5, 10, 15, 20].map((n) => (
            <g key={n}>
              <text x="0" y={y(n) + 5}>
                {n}
              </text>
              <path d={'M34 ' + y(n) + 'H954'} stroke="var(--line)" />
            </g>
          ))}
          <path d={'M' + x(index) + ' 8V235'} stroke="currentColor" strokeDasharray="4 4" />
          {lines.map((line, k) => (
            <g key={k} stroke={k ? 'var(--mint)' : 'var(--red)'} strokeWidth="3" fill="white">
              <path
                fill="none"
                strokeLinejoin="round"
                d={line
                  .map((pos, i) => (pos ? (line[i - 1] ? 'L' : 'M') + x(i) + ' ' + y(pos) : ''))
                  .join(' ')}
              />
              {line.map(
                (pos, i) => pos && <circle key={i} cx={x(i)} cy={y(pos)} r={index === i ? 7 : 4} />,
              )}
            </g>
          ))}
          {races.map((r, i) => (
            <g key={r.round} onMouseEnter={() => highlight(i)} onClick={() => highlight(i)}>
              <text x={x(i)} y="257" textAnchor="middle">
                {r.round}
              </text>
              <rect x={x(i) - 20} y="0" width="40" height="264" fill="transparent" />
            </g>
          ))}
        </svg>
      </div>
      <input
        type="range"
        min="0"
        max={races.length - 1}
        aria-label="Выбрать этап"
        value={index}
        onChange={(e) => highlight(+e.target.value)}
      />
      <div className="legend">
        <button onClick={() => open({ race: races[index] })}>
          {pad(index + 1)} / {races[index].name} <ArrowUpRight size={17} />
        </button>
        {pair.map((d, k) => (
          <span key={k}>
            <i />
            {d.code} &nbsp; {lines[k][index] ?? '—'}
          </span>
        ))}
      </div>
    </section>
  )
}

export default function Comparison({ year, data, pair, setPair, open }) {
  const { drivers } = data
  const left = drivers.find((d) => d.id === pair[0]) || drivers[0]
  const right =
    drivers.find((d) => d.id === pair[1] && d !== left) || drivers.find((d) => d !== left)
  if (!right) return <p>Недостаточно данных для сравнения.</p>
  const selected = [left, right]
  function choose(i, id) {
    const ids = selected.map((d) => d.id)
    ids[i] = id
    setPair(ids)
  }
  return (
    <div className="compare">
      <div className="selectors">
        {selected.map((d, i) => (
          <div key={i}>
            <Select label={'Пилот ' + (i + 1)} value={d.id} onChange={(id) => choose(i, id)}>
              {drivers.map((item) => (
                <option key={item.id} value={item.id} disabled={item.id === selected[1 - i].id}>
                  {item.name}
                </option>
              ))}
            </Select>
            <small>{d.team}</small>
          </div>
        ))}
      </div>
      {[
        ['pos', 'Место'],
        ['points', 'Очки'],
        ['wins', 'Победы'],
      ].map(([key, title]) => (
        <div className="metric" key={key}>
          <b>{left[key]}</b>
          {title}
          <b>{right[key]}</b>
        </div>
      ))}
      <History {...{ year, open }} pair={selected} />
    </div>
  )
}
