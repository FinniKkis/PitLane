import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, ArrowRight, Star, Flag, Menu, X, ChevronRight } from 'lucide-react'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope'
import '@fontsource-variable/unbounded'
import './styles.css'
import './details.css'
import { restore, save } from './storage'
import { archive, fetchSeason } from './api'
import { seasons, formatted, pad } from './model'
import { teamStyle } from './teamColors'
import { useRemote } from './hooks'
import { Status, Select, Track, StarButton } from './ui'
import { Roster, Calendar, Profile, Race } from './pages'
import Comparison from './Comparison'

const pages = {
  home: 'Обзор',
  calendar: 'Календарь',
  drivers: 'Пилоты',
  teams: 'Команды',
  compare: 'Сравнение',
  favorites: 'Избранное',
}
const currentPage = () =>
  Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'home'

function Header({ page, year, change }) {
  const [menu, setMenu] = useState(false)
  const link = (key) => (
    <a
      key={key}
      href={'#' + key}
      aria-current={page === key ? 'page' : undefined}
      onClick={() => setMenu(false)}
    >
      {pages[key]}
    </a>
  )
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false)
      }}
    >
      <div className="wrap top">
        <a className="brand" href="#home" onClick={() => setMenu(false)}>
          <img src="./mark.svg" alt="" />
          PitLane
        </a>
        <nav className={menu ? 'open' : ''}>{Object.keys(pages).slice(0, -1).map(link)}</nav>
        <div className="controls">
          <a
            className="icon fav"
            aria-label="Избранное"
            title="Избранное"
            href="#favorites"
            onClick={() => setMenu(false)}
            aria-current={page === 'favorites' ? 'page' : undefined}
          >
            <Star size={21} />
          </a>
          <Select
            label="Сезон"
            value={year}
            onChange={(year) => {
              change({ year })
              setMenu(false)
            }}
          >
            {seasons.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </Select>
          <button
            className="icon menu"
            aria-label="Меню"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

function Home({ data, year, open, prefs, change }) {
  const race = data.races.find((r) => r.round === data.round) || data.races.at(-1)
  return (
    <>
      <section className="hero">
        <div className="slashes"></div>
        <div className="wrap poster">
          <div className="eyebrow line">
            <span>
              <i />
              Сезон {year}
            </span>
            <b />
            <span>
              Этап {pad(race.round)} / {data.races.length} <span className="checks" />
            </span>
          </div>
          <h1 lang="en">Formula One</h1>
          <img className="car" src="./car.png" fetchPriority="high" alt="Гоночный болид PitLane" />
          <div className="feature">
            <div className="eyebrow">
              <Flag size={14} />
              Последний этап
            </div>
            <h2>{race.name}</h2>
            <p>{formatted(race.date)}</p>
            <button className="btn" onClick={() => open({ race })}>
              Результаты <ArrowUpRight size={18} />
            </button>
          </div>
          <figure className="circuit">
            <Track race={race} />
            <figcaption>{race.circuit}</figcaption>
          </figure>
        </div>
      </section>
      <div className="wrap boards">
        {['drivers', 'teams'].map((key) => {
          const personal = key === 'drivers'
          const rows = data[key]
          return (
            <section key={key}>
              <div className="boardTitle">
                <h2>{personal ? 'Личный зачёт' : 'Кубок конструкторов'}</h2>
                <a href={'#' + key}>
                  {personal ? 'Все пилоты' : 'Все команды'} <ArrowRight size={16} />
                </a>
              </div>
              <div className="ranking">
                <div className="row labels">
                  <span>Поз.</span>
                  <span>{personal ? 'Пилот' : 'Команда'}</span>
                  <span>Победы</span>
                  <span>Очки</span>
                </div>
                {rows.slice(0, 5).map((item) => (
                  <div key={item.id} className="row" style={teamStyle(year, item)}>
                    <button onClick={() => open({ item })}>
                      <strong className="rank">{pad(item.pos)}</strong>
                      <span className="who">
                        {personal && <b className="code">{item.code}</b>}
                        <span>
                          {item.name}
                          {personal && <small>{item.team}</small>}
                        </span>
                        {!personal && (
                          <span className="bar">
                            <i style={{ width: (item.points / rows[0].points) * 100 + '%' }} />
                          </span>
                        )}
                      </span>
                      <span>{item.wins}</span>
                      <strong>{item.points}</strong>
                    </button>
                    <StarButton {...{ item, prefs, change }} />
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

function Season({ page, prefs, change }) {
  const { year } = prefs
  const load = useCallback(() => fetchSeason(year), [year])
  const remote = useRemote(load, archive[year])
  const [modal, open] = useState(null)
  const [pair, setPair] = useState([])
  const close = () => open(null)
  const { data } = remote
  const shared = { year, data, open, prefs, change, close }
  function compare(item) {
    setPair([item.id, data.drivers.find((d) => d.id !== item.id)?.id])
    close()
    location.hash = 'compare'
  }
  useEffect(() => {
    close()
    window.scrollTo(0, 0)
    document.title = pages[page] + '   ' + year + ' - PitLane'
  }, [page, year])
  return (
    <>
      <main>
        {remote.status !== 'ready' && (
          <div className={'notice ' + remote.status}>
            <Status remote={remote} />
          </div>
        )}
        {page === 'home' ? (
          <Home {...shared} />
        ) : (
          <div className="wrap content" key={page}>
            <div className="eyebrow crumb">
              <a href="#home">Обзор</a>
              <ChevronRight size={15} />
              Сезон {year}
            </div>
            <h1>{pages[page]}</h1>
            {page === 'calendar' ? (
              <Calendar {...shared} />
            ) : page === 'compare' ? (
              <Comparison {...{ ...shared, pair, setPair }} />
            ) : (
              <Roster {...shared} page={page} />
            )}
          </div>
        )}
      </main>
      {modal?.item && <Profile {...shared} item={modal.item} compare={compare} />}
      {modal?.race && <Race {...shared} race={modal.race} />}
      <footer>
        <div className="wrap">
          <b>PITLANE / {year}</b>
          <span>Неофициальный проект о Формуле-1</span>
          <a href="https://github.com/jolpica/jolpica-f1" target="_blank" rel="noreferrer">
            Данные Jolpica F1 <ArrowUpRight size={15} />
          </a>
        </div>
      </footer>
    </>
  )
}

function App() {
  const [prefs, setPrefs] = useState(restore)
  const [page, setPage] = useState(currentPage)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const sync = () => setPage(currentPage())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function change(patch) {
    const next = { ...prefs, ...patch }
    setFailed(!save(next))
    setPrefs(next)
  }
  return (
    <>
      <Header page={page} year={prefs.year} change={change} />
      {failed && (
        <div role="alert" className="status">
          Браузер запретил сохранение. Изменения действуют до перезагрузки.
        </div>
      )}
      <Season key={prefs.year} {...{ page, prefs, change }} />
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
