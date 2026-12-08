import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import { DatePresetKey } from '@/types/activityHistory'

dayjs.extend(utc)
dayjs.extend(timezone)

export const VIETNAM_TIMEZONE = 'Asia/Ho_Chi_Minh'

/**
 * Backend LocalDateTime values represent server business time in Asia/Ho_Chi_Minh (UTC+7)
 * when sent without offset, or ISO timestamps with Z/offset.
 */
export function parseInVietnamTz(dateStr?: string | null): dayjs.Dayjs | null {
  if (!dateStr) return null
  const trimmed = dateStr.trim()
  if (!trimmed) return null

  const hasExplicitOffset = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed)
  const parsed = hasExplicitOffset
    ? dayjs(trimmed).tz(VIETNAM_TIMEZONE)
    : dayjs.tz(trimmed, VIETNAM_TIMEZONE)

  return parsed.isValid() ? parsed : null
}

export function formatVietnamDateTime(dateStr?: string | null, pattern = 'YYYY-MM-DD HH:mm:ss'): string {
  const parsed = parseInVietnamTz(dateStr)
  if (!parsed) return 'Chưa có dữ liệu'
  return parsed.format(pattern)
}

export function formatVietnamTimeShort(dateStr?: string | null): string {
  const parsed = parseInVietnamTz(dateStr)
  if (!parsed) return '—'
  return parsed.format('DD/MM/YYYY HH:mm:ss')
}

/**
 * Compute ISO-8601 local date-time bounds (YYYY-MM-DDTHH:mm:ss) in Asia/Ho_Chi_Minh (UTC+7)
 * compatible with Spring Boot @DateTimeFormat(iso = ISO.DATE_TIME) LocalDateTime parameters.
 */
export function getDateRangeForPreset(
  preset: DatePresetKey,
  nowInput?: dayjs.ConfigType
): { from?: string; to?: string } {
  if (preset === 'all' || preset === 'custom') {
    return {}
  }

  const now = nowInput ? dayjs(nowInput).tz(VIETNAM_TIMEZONE) : dayjs().tz(VIETNAM_TIMEZONE)

  switch (preset) {
    case 'today': {
      return {
        from: now.startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
        to: now.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    case 'yesterday': {
      const y = now.subtract(1, 'day')
      return {
        from: y.startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
        to: y.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    case 'last7days': {
      return {
        from: now.subtract(6, 'day').startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
        to: now.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    case 'last30days': {
      return {
        from: now.subtract(29, 'day').startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
        to: now.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    case 'thisMonth': {
      return {
        from: now.startOf('month').format('YYYY-MM-DDTHH:mm:ss'),
        to: now.endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    case 'lastMonth': {
      const prev = now.subtract(1, 'month')
      return {
        from: prev.startOf('month').format('YYYY-MM-DDTHH:mm:ss'),
        to: prev.endOf('month').format('YYYY-MM-DDTHH:mm:ss'),
      }
    }
    default:
      return {}
  }
}


/**
 * Convert VN Asia/Ho_Chi_Minh bounds for a preset into UTC ISO-8601 strings (with Z)
 * for endpoints storing UTC timestamps (e.g. /api/v2/sessions/login-history).
 */
export function getUtcDateRangeForPreset(
  preset: DatePresetKey,
  nowInput?: dayjs.ConfigType
): { from?: string; to?: string } {
  const local = getDateRangeForPreset(preset, nowInput)
  return {
    from: local.from ? dayjs.tz(local.from, VIETNAM_TIMEZONE).utc().format('YYYY-MM-DDTHH:mm:ss[Z]') : undefined,
    to: local.to ? dayjs.tz(local.to, VIETNAM_TIMEZONE).utc().format('YYYY-MM-DDTHH:mm:ss[Z]') : undefined,
  }
}

export function formatLastLoginVietnam(dateStr?: string | null): string {
  const parsed = parseInVietnamTz(dateStr)
  if (!parsed) return 'Chưa ghi nhận đăng nhập'
  return parsed.format('YYYY-MM-DD HH:mm:ss')
}
