import dayjs, { Dayjs } from 'dayjs'

export const BUSINESS_TIMEZONE = 'Asia/Ho_Chi_Minh'

/**
 * Returns today's calendar date string (YYYY-MM-DD) in the business timezone (Asia/Ho_Chi_Minh, UTC+7).
 */
export const getBusinessTodayString = (now: Date = new Date()): string => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const year = parts.find(p => p.type === 'year')?.value
  const month = parts.find(p => p.type === 'month')?.value
  const day = parts.find(p => p.type === 'day')?.value
  if (year && month && day) {
    return `${year}-${month}-${day}`
  }
  return dayjs(now).format('YYYY-MM-DD')
}

/**
 * Strictly parses a YYYY-MM-DD calendar string and verifies the calendar date exists (e.g. leap-year check).
 */
export const parseIsoDateParts = (
  dateStr?: string | null
): { year: number; month: number; day: number } | null => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null
  const [year, month, day] = dateStr.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null
  }
  return { year, month, day }
}

/**
 * Computes exact integer calendar days between startDateStr and endDateStr (end - start).
 * Immune to browser timezone and DST shifts.
 */
export const diffCalendarDays = (
  startDateStr?: string | null,
  endDateStr?: string | null
): number | null => {
  const s = parseIsoDateParts(startDateStr)
  const e = parseIsoDateParts(endDateStr)
  if (!s || !e) return null
  const startMs = Date.UTC(s.year, s.month - 1, s.day)
  const endMs = Date.UTC(e.year, e.month - 1, e.day)
  return Math.round((endMs - startMs) / 86_400_000)
}

/**
 * Adds a number of calendar days to a YYYY-MM-DD date string and returns YYYY-MM-DD.
 * Immune to browser timezone and DST shifts.
 */
export const addCalendarDays = (
  startDateStr?: string | null,
  days?: number | null
): string | null => {
  const s = parseIsoDateParts(startDateStr)
  if (!s || days === null || days === undefined || !Number.isFinite(days)) return null
  const result = new Date(Date.UTC(s.year, s.month - 1, s.day + Math.trunc(days)))
  const y = String(result.getUTCFullYear()).padStart(4, '0')
  const m = String(result.getUTCMonth() + 1).padStart(2, '0')
  const d = String(result.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Formats YYYY-MM-DD into DD/MM/YYYY without timezone shifts.
 */
export const formatIsoDateVN = (dateStr?: string | null): string => {
  const p = parseIsoDateParts(dateStr)
  if (!p) return '—'
  return `${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')}/${String(p.year).padStart(4, '0')}`
}

/**
 * Business rule: Group A dates must not be in the past.
 * Disables any date strictly before the beginning of today in Ant Design DatePicker.
 * Today and future dates return false (meaning selectable).
 */
export const disablePastDates = (current: Dayjs | null): boolean => {
  if (!current) return false
  return current.isBefore(dayjs().startOf('day'))
}

/**
 * Disables today and all past dates in Ant Design DatePicker (for durations requiring >= 1 day).
 */
export const disableDatesOnOrBeforeToday = (
  current: Dayjs | null,
  businessTodayStr?: string
): boolean => {
  if (!current) return false
  const todayStr = businessTodayStr || getBusinessTodayString()
  return current.format('YYYY-MM-DD') <= todayStr
}

/**
 * Disables dates before a minimum threshold (defaults to today).
 * If minDate is provided and is in the future, dates before minDate are disabled.
 * If minDate is in the past or not provided, dates before today are disabled.
 */
export const disableDatesBefore = (
  current: Dayjs | null,
  minDate?: Dayjs | string | null
): boolean => {
  if (!current) return false
  const today = dayjs().startOf('day')
  if (!minDate) {
    return current.isBefore(today)
  }
  const min = dayjs(minDate).startOf('day')
  const effectiveMin = min.isAfter(today) ? min : today
  return current.isBefore(effectiveMin)
}

/**
 * Validates whether a date string (YYYY-MM-DD) is not in the past.
 * If initialDate is provided and matches val (case: preserving old past date in edit mode),
 * it is considered valid.
 */
export const isNotPastDate = (
  val?: string | null,
  initialDate?: string | null
): boolean => {
  if (!val) return true
  if (initialDate && (val === initialDate || dayjs(val).isSame(dayjs(initialDate), 'day'))) {
    return true
  }
  const d = dayjs(val, 'YYYY-MM-DD', true)
  if (!d.isValid()) return false
  return !d.isBefore(dayjs().startOf('day'))
}

/**
 * Validates whether endDate is not before startDate (YYYY-MM-DD).
 */
export const isDateRangeValid = (
  startDate?: string | null,
  endDate?: string | null
): boolean => {
  if (!startDate || !endDate) return true
  const start = dayjs(startDate, 'YYYY-MM-DD', true)
  const end = dayjs(endDate, 'YYYY-MM-DD', true)
  if (!start.isValid() || !end.isValid()) return true
  return !end.isBefore(start, 'day')
}
