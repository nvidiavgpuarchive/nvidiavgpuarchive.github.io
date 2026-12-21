// Formatting shared by the app and the static pages.

const BYTE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const

// "2.3 GB" (binary multiples, as the file sizes are shown elsewhere), in `locale`.
export const formatBytes = (bytes: number, locale = 'en') => {
  if (!bytes) {
    return ''
  }

  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1)
  const value = bytes / 1024 ** exponent

  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: value >= 10 || exponent === 0 ? 0 : 1,
    style: 'unit',
    unit: BYTE_UNITS[exponent],
    unitDisplay: 'short',
  }).format(value)
}

// A YYYY-MM-DD date as "Nov 24, 2026" (or the locale's equivalent); anything
// else is returned as it is.
export const formatDate = (date: string, locale = 'en') => {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : undefined

  if (!parsed || Number.isNaN(parsed.getTime())) {
    return date
  }

  return parsed.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  })
}
