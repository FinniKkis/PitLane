import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seasons, matches, validateNote, seasonData, classify } from '../src/model.js'
import { archive } from '../src/api.js'

test('Каждый этап архива имеет результат, победителя и уникальных пилотов', () => {
  for (const year of seasons) {
    const { races, results, drivers } = archive[year]
    assert.ok(races.length > 0)
    for (const { round } of races) {
      const rows = results[round]
      assert.equal(rows[0].place, '1')
      assert.equal(new Set(rows.map((r) => r.id)).size, rows.length)
      assert.ok(rows.every((r) => drivers.some((d) => d.id === r.id)))
    }
  }
})

test('Поиск учитывает регистр, пробелы и букву ё', () => {
  assert.ok(matches('  хираКАва ', 'Рё Хиракава'))
  assert.ok(matches('ре', 'Рё'))
  assert.ok(!matches('qqqq', 'Red Bull'))
})

test('Заметка не может быть пустой или длиннее 300 символов', () => {
  assert.ok(validateNote('  '))
  assert.equal(validateNote('a'.repeat(300)), '')
  assert.ok(validateNote('a'.repeat(301)))
})

test('Пустой ответ календаря распознаётся', () => {
  const empty = { StandingsTable: { StandingsLists: [] } }
  assert.equal(seasonData({ RaceTable: { Races: [] } }, empty, empty), null)
})

test('Сход не превращается в финишную позицию', () => {
  const row = {
    Driver: { driverId: 'norris' },
    Constructor: { name: 'McLaren' },
    positionText: 'R',
    position: '18',
    status: 'Engine',
  }
  assert.equal(classify({ Results: [row] })[0].place, 'R')
})
