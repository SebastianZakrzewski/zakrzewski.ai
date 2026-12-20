const polishDate = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatPostDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate)
  if (!match) {
    throw new RangeError('Nieprawidłowa data wpisu')
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return polishDate.format(new Date(Date.UTC(year, month - 1, day)))
}
