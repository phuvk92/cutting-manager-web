import { describe, expect, it } from 'vitest'
import {
  formatLastLoginVietnam,
  formatVietnamDateTime,
  formatVietnamTimeShort,
  getDateRangeForPreset,
  getUtcDateRangeForPreset,
} from './activityTime'

describe('activityTime (Asia/Ho_Chi_Minh UTC+7)', () => {
  it('returns fallback for null, undefined, empty, or invalid timestamps', () => {
    expect(formatVietnamDateTime(null)).toBe('Chưa có dữ liệu')
    expect(formatVietnamDateTime(undefined)).toBe('Chưa có dữ liệu')
    expect(formatVietnamDateTime('')).toBe('Chưa có dữ liệu')
    expect(formatVietnamDateTime('not-a-date')).toBe('Chưa có dữ liệu')
    expect(formatVietnamTimeShort(null)).toBe('—')
    expect(formatLastLoginVietnam(null)).toBe('Chưa ghi nhận đăng nhập')
  })

  it('converts UTC ISO string with Z to UTC+7', () => {
    expect(formatVietnamDateTime('2026-12-08T00:00:00Z')).toBe('2026-12-08 07:00:00')
    expect(formatVietnamTimeShort('2026-12-08T00:00:00Z')).toBe('08/12/2026 07:00:00')
    expect(formatLastLoginVietnam('2026-12-08T09:15:30Z')).toBe('2026-12-08 16:15:30')
  })

  it('returns empty range for all and custom presets', () => {
    expect(getDateRangeForPreset('all')).toEqual({})
    expect(getDateRangeForPreset('custom')).toEqual({})
    expect(getUtcDateRangeForPreset('all')).toEqual({})
    expect(getUtcDateRangeForPreset('custom')).toEqual({})
  })

  it('returns valid start/end ISO strings for date presets and UTC conversion', () => {
    for (const preset of ['today', 'yesterday', 'last7days', 'last30days', 'thisMonth', 'lastMonth'] as const) {
      const range = getDateRangeForPreset(preset, '2026-12-08T10:00:00+07:00')
      expect(range.from).toBeTruthy()
      expect(range.to).toBeTruthy()
      expect(range.from! <= range.to!).toBe(true)
    }
    const utcToday = getUtcDateRangeForPreset('today', '2026-12-08T10:00:00+07:00')
    expect(utcToday.from).toBe('2026-12-07T17:00:00Z')
    expect(utcToday.to).toBe('2026-12-08T16:59:59Z')
  })
})
