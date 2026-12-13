import {
  addCalendarDays,
  diffCalendarDays,
  parseIsoDateParts,
} from './dateRules'

export type CustomDateErrorType =
  | 'REQUIRED'
  | 'PAST_DATE'
  | 'NOT_AFTER_START'
  | 'INVALID_DATE'
  | null

export interface UserDurationCalculationInput {
  isAdmin: boolean
  isEdit: boolean
  role: 'ADMIN' | 'AGENT' | 'USER'
  selectedPreset: number
  customDays: number | null
  directExpirationDate: string | null | undefined
  existingUserAllocatedDays?: number | null
  existingUserExpirationDate?: string | null
  businessTodayStr: string
}

export interface UserDurationCalculationResult {
  isAdminDirectCustomMode: boolean
  allocatedDays: number | null
  projectedExpirationDate: string | null
  oldDays: number
  deltaDays: number
  customDateErrorType: CustomDateErrorType
}

/**
 * Computes synchronized allocated days and projected expiration date for user creation/editing.
 * When Admin selects "Tùy chỉnh" (selectedPreset === -1) for role USER, directExpirationDate
 * is the single source of truth; preset defaults are never used as fallback.
 */
export function calculateUserDurationSummary(
  input: UserDurationCalculationInput
): UserDurationCalculationResult {
  const {
    isAdmin,
    isEdit,
    role,
    selectedPreset,
    customDays,
    directExpirationDate,
    existingUserAllocatedDays,
    existingUserExpirationDate,
    businessTodayStr,
  } = input

  const isAdminDirectCustomMode = isAdmin && role === 'USER' && selectedPreset === -1
  const oldDays = isEdit && existingUserAllocatedDays && existingUserAllocatedDays > 0
    ? existingUserAllocatedDays
    : 0

  if (isAdminDirectCustomMode) {
    if (!directExpirationDate) {
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: null,
        projectedExpirationDate: null,
        oldDays,
        deltaDays: 0,
        customDateErrorType: 'REQUIRED',
      }
    }

    if (!parseIsoDateParts(directExpirationDate)) {
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: null,
        projectedExpirationDate: null,
        oldDays,
        deltaDays: 0,
        customDateErrorType: 'INVALID_DATE',
      }
    }

    if (!isEdit) {
      const diff = diffCalendarDays(businessTodayStr, directExpirationDate)
      if (diff === null) {
        return {
          isAdminDirectCustomMode: true,
          allocatedDays: null,
          projectedExpirationDate: null,
          oldDays,
          deltaDays: 0,
          customDateErrorType: 'INVALID_DATE',
        }
      }
      if (diff < 0) {
        return {
          isAdminDirectCustomMode: true,
          allocatedDays: null,
          projectedExpirationDate: null,
          oldDays,
          deltaDays: 0,
          customDateErrorType: 'PAST_DATE',
        }
      }
      if (diff === 0) {
        return {
          isAdminDirectCustomMode: true,
          allocatedDays: null,
          projectedExpirationDate: null,
          oldDays,
          deltaDays: 0,
          customDateErrorType: 'NOT_AFTER_START',
        }
      }
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: diff,
        projectedExpirationDate: directExpirationDate,
        oldDays: 0,
        deltaDays: diff,
        customDateErrorType: null,
      }
    }

    // Edit mode with Admin custom direct expiration date
    if (existingUserExpirationDate && directExpirationDate === existingUserExpirationDate) {
      const diffFromToday = diffCalendarDays(businessTodayStr, directExpirationDate)
      const effectiveDays = oldDays > 0
        ? oldDays
        : (diffFromToday !== null && diffFromToday >= 1 ? diffFromToday : null)
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: effectiveDays,
        projectedExpirationDate: directExpirationDate,
        oldDays,
        deltaDays: effectiveDays !== null ? effectiveDays - oldDays : 0,
        customDateErrorType: null,
      }
    }

    const diffFromToday = diffCalendarDays(businessTodayStr, directExpirationDate)
    if (diffFromToday === null) {
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: null,
        projectedExpirationDate: null,
        oldDays,
        deltaDays: 0,
        customDateErrorType: 'INVALID_DATE',
      }
    }
    if (diffFromToday < 0) {
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: null,
        projectedExpirationDate: null,
        oldDays,
        deltaDays: 0,
        customDateErrorType: 'PAST_DATE',
      }
    }

    let nextDays: number | null = null
    if (
      existingUserExpirationDate &&
      (diffCalendarDays(businessTodayStr, existingUserExpirationDate) ?? -1) >= 0 &&
      oldDays > 0
    ) {
      const deltaFromOld = diffCalendarDays(existingUserExpirationDate, directExpirationDate)
      nextDays = deltaFromOld !== null ? oldDays + deltaFromOld : null
    } else {
      nextDays = diffFromToday
    }

    if (nextDays === null || nextDays <= 0) {
      return {
        isAdminDirectCustomMode: true,
        allocatedDays: null,
        projectedExpirationDate: null,
        oldDays,
        deltaDays: 0,
        customDateErrorType: 'NOT_AFTER_START',
      }
    }

    return {
      isAdminDirectCustomMode: true,
      allocatedDays: nextDays,
      projectedExpirationDate: directExpirationDate,
      oldDays,
      deltaDays: nextDays - oldDays,
      customDateErrorType: null,
    }
  }

  // Fixed preset or Agent custom days mode
  const allocatedDays = selectedPreset === -1
    ? (customDays !== null && customDays > 0 ? customDays : null)
    : selectedPreset

  if (allocatedDays === null) {
    return {
      isAdminDirectCustomMode: false,
      allocatedDays: null,
      projectedExpirationDate: null,
      oldDays,
      deltaDays: 0,
      customDateErrorType: null,
    }
  }

  const deltaDays = isEdit ? allocatedDays - oldDays : allocatedDays
  let projectedExpirationDate: string | null
  if (
    isEdit &&
    existingUserExpirationDate &&
    (diffCalendarDays(businessTodayStr, existingUserExpirationDate) ?? -1) > 0
  ) {
    projectedExpirationDate = addCalendarDays(existingUserExpirationDate, deltaDays)
  } else {
    projectedExpirationDate = addCalendarDays(businessTodayStr, allocatedDays)
  }

  return {
    isAdminDirectCustomMode: false,
    allocatedDays,
    projectedExpirationDate,
    oldDays,
    deltaDays,
    customDateErrorType: null,
  }
}
