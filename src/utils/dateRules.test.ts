import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import {
  disablePastDates,
  disableDatesBefore,
  disableDatesOnOrBeforeToday,
  isNotPastDate,
  isDateRangeValid,
  diffCalendarDays,
  addCalendarDays,
  parseIsoDateParts,
  formatIsoDateVN,
} from './dateRules'

describe('dateRules utils', () => {
  describe('disablePastDates', () => {
    it('disables yesterday and earlier', () => {
      const yesterday = dayjs().subtract(1, 'day')
      expect(disablePastDates(yesterday)).toBe(true)
    })

    it('allows today', () => {
      const today = dayjs()
      expect(disablePastDates(today)).toBe(false)
    })

    it('allows future dates', () => {
      const tomorrow = dayjs().add(1, 'day')
      expect(disablePastDates(tomorrow)).toBe(false)
    })

    it('handles null/undefined gracefully', () => {
      expect(disablePastDates(null)).toBe(false)
    })
  })

  describe('disableDatesBefore', () => {
    it('disables dates before minDate when minDate is in the future', () => {
      const minDate = dayjs().add(5, 'day').format('YYYY-MM-DD')
      const targetBeforeMin = dayjs().add(3, 'day')
      const targetOnMin = dayjs().add(5, 'day')
      const targetAfterMin = dayjs().add(6, 'day')

      expect(disableDatesBefore(targetBeforeMin, minDate)).toBe(true)
      expect(disableDatesBefore(targetOnMin, minDate)).toBe(false)
      expect(disableDatesBefore(targetAfterMin, minDate)).toBe(false)
    })

    it('defaults to today when minDate is not provided', () => {
      const yesterday = dayjs().subtract(1, 'day')
      expect(disableDatesBefore(yesterday, null)).toBe(true)
      expect(disableDatesBefore(dayjs(), null)).toBe(false)
    })

    it('enforces today if minDate is in the past', () => {
      const pastMinDate = dayjs().subtract(10, 'day').format('YYYY-MM-DD')
      const yesterday = dayjs().subtract(1, 'day')
      expect(disableDatesBefore(yesterday, pastMinDate)).toBe(true)
      expect(disableDatesBefore(dayjs(), pastMinDate)).toBe(false)
    })
  })

  describe('isNotPastDate', () => {
    it('returns true for empty or null date', () => {
      expect(isNotPastDate(null)).toBe(true)
      expect(isNotPastDate(undefined)).toBe(true)
      expect(isNotPastDate('')).toBe(true)
    })

    it('returns false for past date when no initialDate matches', () => {
      const past = dayjs().subtract(2, 'day').format('YYYY-MM-DD')
      expect(isNotPastDate(past)).toBe(false)
    })

    it('returns true for today and future date', () => {
      const today = dayjs().format('YYYY-MM-DD')
      const future = dayjs().add(30, 'day').format('YYYY-MM-DD')
      expect(isNotPastDate(today)).toBe(true)
      expect(isNotPastDate(future)).toBe(true)
    })

    it('preserves old past date if unchanged in edit mode', () => {
      const oldPast = '2023-01-15'
      expect(isNotPastDate(oldPast, oldPast)).toBe(true)
    })

    it('rejects past date if changed to another past date', () => {
      const oldPast = '2023-01-15'
      const newPast = '2023-05-20'
      expect(isNotPastDate(newPast, oldPast)).toBe(false)
    })
  })

  describe('isDateRangeValid', () => {
    it('returns true when startDate or endDate is missing', () => {
      expect(isDateRangeValid(null, '2026-12-01')).toBe(true)
      expect(isDateRangeValid('2026-12-01', null)).toBe(true)
    })

    it('returns true when endDate is on or after startDate', () => {
      expect(isDateRangeValid('2026-11-01', '2026-11-01')).toBe(true)
      expect(isDateRangeValid('2026-11-01', '2026-11-10')).toBe(true)
    })

    it('returns false when endDate is before startDate', () => {
      expect(isDateRangeValid('2026-11-10', '2026-11-01')).toBe(false)
    })
  })

  describe('calendar date helpers', () => {
    it('computes exact calendar days across months, years, and leap years', () => {
      expect(diffCalendarDays('2026-12-13', '2026-12-23')).toBe(10)
      expect(diffCalendarDays('2026-12-13', '2027-01-13')).toBe(31)
      expect(diffCalendarDays('2026-12-13', '2027-12-13')).toBe(365)
      expect(diffCalendarDays('2028-02-01', '2028-03-01')).toBe(29)
      expect(diffCalendarDays('2027-02-01', '2027-03-01')).toBe(28)
      expect(diffCalendarDays('2026-12-13', '2026-12-13')).toBe(0)
      expect(diffCalendarDays('2026-12-13', '2026-12-12')).toBe(-1)
    })

    it('adds calendar days and formats VN dates without timezone drift', () => {
      expect(addCalendarDays('2026-12-13', 10)).toBe('2026-12-23')
      expect(addCalendarDays('2026-12-13', 31)).toBe('2027-01-13')
      expect(addCalendarDays('2026-12-13', 365)).toBe('2027-12-13')
      expect(formatIsoDateVN('2026-12-23')).toBe('23/12/2026')
      expect(parseIsoDateParts('2026-02-29')).toBeNull()
      expect(parseIsoDateParts('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 })
    })

    it('disables today and past dates in disableDatesOnOrBeforeToday', () => {
      expect(disableDatesOnOrBeforeToday(dayjs('2026-12-12'), '2026-12-13')).toBe(true)
      expect(disableDatesOnOrBeforeToday(dayjs('2026-12-13'), '2026-12-13')).toBe(true)
      expect(disableDatesOnOrBeforeToday(dayjs('2026-12-14'), '2026-12-13')).toBe(false)
    })
  })
})
