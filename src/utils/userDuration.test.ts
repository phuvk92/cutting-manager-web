import { describe, it, expect } from 'vitest'
import { calculateUserDurationSummary } from './userDuration'

describe('calculateUserDurationSummary', () => {
  const START_DATE = '2026-12-13'

  it('uses directExpirationDate as Single Source of Truth in Admin Custom mode (prompt benchmark table)', () => {
    // 23/12/2026 -> 10 days
    const case10 = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360, // stale preset value must be ignored
      directExpirationDate: '2026-12-23',
      businessTodayStr: START_DATE,
    })
    expect(case10.isAdminDirectCustomMode).toBe(true)
    expect(case10.projectedExpirationDate).toBe('2026-12-23')
    expect(case10.allocatedDays).toBe(10)
    expect(case10.deltaDays).toBe(10)
    expect(case10.customDateErrorType).toBeNull()

    // 13/01/2027 -> 31 days
    const case31 = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360,
      directExpirationDate: '2027-01-13',
      businessTodayStr: START_DATE,
    })
    expect(case31.projectedExpirationDate).toBe('2027-01-13')
    expect(case31.allocatedDays).toBe(31)

    // 13/12/2027 -> 365 days
    const case365 = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360,
      directExpirationDate: '2027-12-13',
      businessTodayStr: START_DATE,
    })
    expect(case365.projectedExpirationDate).toBe('2027-12-13')
    expect(case365.allocatedDays).toBe(365)
  })

  it('does NOT fall back to 360 or stale customDays when directExpirationDate is empty in Custom mode', () => {
    const missing = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360,
      directExpirationDate: null,
      businessTodayStr: START_DATE,
    })
    expect(missing.allocatedDays).toBeNull()
    expect(missing.projectedExpirationDate).toBeNull()
    expect(missing.customDateErrorType).toBe('REQUIRED')
  })

  it('rejects directExpirationDate equal to or before start date in Custom mode without stale output', () => {
    const sameDay = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360,
      directExpirationDate: START_DATE,
      businessTodayStr: START_DATE,
    })
    expect(sameDay.allocatedDays).toBeNull()
    expect(sameDay.projectedExpirationDate).toBeNull()
    expect(sameDay.customDateErrorType).toBe('NOT_AFTER_START')

    const pastDay = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 360,
      directExpirationDate: '2026-12-12',
      businessTodayStr: START_DATE,
    })
    expect(pastDay.allocatedDays).toBeNull()
    expect(pastDay.projectedExpirationDate).toBeNull()
    expect(pastDay.customDateErrorType).toBe('PAST_DATE')
  })

  it('handles 28, 29 (leap year), 30, 31 day months and cross-year transitions accurately', () => {
    // Non-leap Feb 2027 -> Mar 2027 = 28 days
    const nonLeap = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: null,
      directExpirationDate: '2027-03-01',
      businessTodayStr: '2027-02-01',
    })
    expect(nonLeap.allocatedDays).toBe(28)

    // Leap Feb 2028 -> Mar 2028 = 29 days
    const leap = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: null,
      directExpirationDate: '2028-03-01',
      businessTodayStr: '2028-02-01',
    })
    expect(leap.allocatedDays).toBe(29)

    // 30-day April
    const april = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: null,
      directExpirationDate: '2027-05-01',
      businessTodayStr: '2027-04-01',
    })
    expect(april.allocatedDays).toBe(30)
  })

  it('computes fixed preset correctly even if a stale directExpirationDate was passed', () => {
    const preset30 = calculateUserDurationSummary({
      isAdmin: true,
      isEdit: false,
      role: 'USER',
      selectedPreset: 30,
      customDays: 360,
      directExpirationDate: '2027-12-13',
      businessTodayStr: START_DATE,
    })
    expect(preset30.isAdminDirectCustomMode).toBe(false)
    expect(preset30.allocatedDays).toBe(30)
    expect(preset30.projectedExpirationDate).toBe('2027-01-12')
  })

  it('preserves Agent custom days behavior', () => {
    const agentCustom = calculateUserDurationSummary({
      isAdmin: false,
      isEdit: false,
      role: 'USER',
      selectedPreset: -1,
      customDays: 45,
      directExpirationDate: null,
      businessTodayStr: START_DATE,
    })
    expect(agentCustom.isAdminDirectCustomMode).toBe(false)
    expect(agentCustom.allocatedDays).toBe(45)
    expect(agentCustom.projectedExpirationDate).toBe('2027-01-27')
  })
})
