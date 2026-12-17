// OpenF1, поле team_colour в финальных гонках 2024, 2025 и 2026 годов.
// https://api.openf1.org/v1/drivers?session_key=9662 (также 9839 и 11436)
const colors2025 = {
  mclaren: '#F47600',
  mercedes: '#00D7B6',
  red_bull: '#4781D7',
  ferrari: '#ED1131',
  williams: '#1868DB',
  rb: '#6C98FF',
  aston_martin: '#229971',
  haas: '#9C9FA2',
  sauber: '#01C00E',
  alpine: '#00A1E8',
}

const colorsByYear = {
  2024: {
    mclaren: '#FF8000',
    mercedes: '#27F4D2',
    red_bull: '#3671C6',
    ferrari: '#E80020',
    williams: '#64C4FF',
    rb: '#6692FF',
    aston_martin: '#229971',
    haas: '#B6BABD',
    sauber: '#52E252',
    alpine: '#0093CC',
  },
  2025: colors2025,
  2026: { ...colors2025, audi: '#F50537', cadillac: '#909090' },
}

export function teamStyle(year, item, filter) {
  const palette = colorsByYear[year]
  const [first, second] = filter ? [filter] : item.teams || [item.id]
  return {
    '--team': palette?.[first] || 'var(--mint)',
    '--team-secondary': palette?.[second],
  }
}
