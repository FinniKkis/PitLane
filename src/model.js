export const seasons = ['2026', '2025', '2024']

const locations = {
  albert_park: 'Австралии',
  shanghai: 'Китая',
  suzuka: 'Японии',
  miami: 'Майами',
  villeneuve: 'Канады',
  monaco: 'Монако',
  catalunya: 'Барселоны',
  red_bull_ring: 'Австрии',
  silverstone: 'Великобритании',
  spa: 'Бельгии',
  hungaroring: 'Венгрии',
  zandvoort: 'Нидерландов',
  monza: 'Италии',
  madring: 'Испании',
  baku: 'Азербайджана',
  sepang: 'Бахрейна в Малайзии',
  marina_bay: 'Сингапура',
  americas: 'США',
  rodriguez: 'Мехико',
  interlagos: 'Сан-Паулу',
  vegas: 'Лас-Вегаса',
  losail: 'Катара',
  yas_marina: 'Абу-Даби',
  bahrain: 'Бахрейна',
  jeddah: 'Саудовской Аравии',
  imola: 'Эмилии-Романьи',
}

const names = {
  antonelli: 'Кими Антонелли',
  max_verstappen: 'Макс Ферстаппен',
  russell: 'Джордж Расселл',
  norris: 'Ландо Норрис',
  hamilton: 'Льюис Хэмилтон',
  leclerc: 'Шарль Леклер',
  piastri: 'Оскар Пиастри',
  hadjar: 'Изак Аджар',
  lawson: 'Лиам Лоусон',
  gasly: 'Пьер Гасли',
  arvid_lindblad: 'Арвид Линдблад',
  colapinto: 'Франко Колапинто',
  bearman: 'Оливер Берман',
  bortoleto: 'Габриэл Бортолето',
  hulkenberg: 'Нико Хюлькенберг',
  sainz: 'Карлос Сайнс',
  ocon: 'Эстебан Окон',
  alonso: 'Фернандо Алонсо',
  albon: 'Алекс Албон',
  tsunoda: 'Юки Цунода',
  ryo_hirakawa: 'Рё Хиракава',
  stroll: 'Лэнс Стролл',
  bottas: 'Валттери Боттас',
  perez: 'Серхио Перес',
  rafael_camara: 'Рафаэл Камара',
  doohan: 'Джек Дуэн',
  kevin_magnussen: 'Кевин Магнуссен',
  ricciardo: 'Даниэль Риккардо',
  zhou: 'Чжоу Гуаньюй',
  sargeant: 'Логан Сарджент',
}

export function driver(d) {
  const full = d.givenName + ' ' + d.familyName
  return {
    id: d.driverId,
    name: names[d.driverId] || full,
    full,
    code: d.code,
    number: d.permanentNumber,
    birth: d.dateOfBirth,
  }
}

export function seasonData(calendar, personal, constructors) {
  const drivers = personal.StandingsTable.StandingsLists[0]
  const teams = constructors.StandingsTable.StandingsLists[0]
  const races = calendar.RaceTable.Races.map(({ round, date, time, Circuit, raceName, season }) => {
    const id = Circuit.circuitId
    const location = id === 'catalunya' && season !== '2026' ? 'Испании' : locations[id]
    return {
      round,
      date,
      time,
      id,
      raceName,
      name: location ? 'Гран-при ' + location : raceName,
      circuit: Circuit.circuitName,
    }
  })
  if (!races.length || !drivers?.DriverStandings.length || !teams?.ConstructorStandings.length)
    return null
  return {
    races,
    round: drivers.round,
    drivers: drivers.DriverStandings.map((d) => ({
      ...driver(d.Driver),
      pos: +d.position,
      points: +d.points,
      wins: +d.wins,
      team: d.Constructors.map((t) => t.name).join(' / '),
      teams: d.Constructors.map((t) => t.constructorId),
    })),
    teams: teams.ConstructorStandings.map((t) => ({
      id: t.Constructor.constructorId,
      name: t.Constructor.name,
      pos: +t.position,
      points: +t.points,
      wins: +t.wins,
    })),
  }
}

export function classify(race) {
  return race.Results.map((r) => ({
    id: r.Driver.driverId,
    name: driver(r.Driver).name,
    team: r.Constructor.name,
    pos: +r.position,
    place: /^\d+$/.test(r.positionText) ? r.position : r.positionText,
    laps: +r.laps,
    grid: +r.grid,
    points: +r.points,
    time: r.Time?.time || r.status,
  }))
}

export const pad = (n) => String(n).padStart(2, '0')
export const formatted = (date) =>
  new Date(date)
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    .replace(' г.', '')
export const matches = (query, ...values) =>
  values
    .join(' ')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .includes(query.trim().toLowerCase().replaceAll('ё', 'е'))

export function validateNote(value) {
  if (!value.trim()) return 'Введите текст заметки.'
  if (value.length > 300) return 'Сократите текст до 300 символов.'
  return ''
}
