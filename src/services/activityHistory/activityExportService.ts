import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  ActivityScope,
  AdminShareActivity,
  CutQuotaLedgerRecord,
  SystemDevice,
  UserSavedFile,
} from '@/types/activityHistory'
import { AuditLogV2Filter } from '@/types/auditV2'
import { formatVietnamDateTime } from '@/utils/activityTime'

const MAX_CLIENT_EXPORT_ROWS = 2000

/**
 * Neutralizes CSV/Excel formula injection (OWASP CSV Injection prevention).
 */
export function sanitizeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return ''
  let str = String(val).replace(/[\r\n]+/g, ' ')
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  const escaped = str.replace(/"/g, '""')
  return `"${escaped}"`
}

export function buildCsvContent(headers: string[], rows: unknown[][]): string {
  const safeRows = rows.slice(0, MAX_CLIENT_EXPORT_ROWS)
  const lines = [
    headers.map(h => sanitizeCsvCell(h)).join(','),
    ...safeRows.map(row => row.map(cell => sanitizeCsvCell(cell)).join(',')),
  ]
  return '\uFEFF' + lines.join('\r\n')
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

export const activityExportService = {
  /**
   * Uses Backend streaming Export API V2 (ADMIN only).
   */
  async exportAuditV2ServerCsv(
    scope: ActivityScope,
    params: AuditLogV2Filter,
    signal?: AbortSignal
  ): Promise<void> {
    if (scope.role !== 'ADMIN') {
      throw new Error('FORBIDDEN_ROLE: Audit V2 Export is restricted to ADMIN')
    }
    const cleanParams: Record<string, unknown> = {}
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        cleanParams[key] = val
      }
    })
    const response = await axiosClient.get(API_ENDPOINTS.AUDIT_V2_EXPORT, {
      params: cleanParams,
      responseType: 'blob',
      signal,
    })
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `pcut-audit-v2-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },

  exportCutQuotaLedgerCsv(scope: ActivityScope, records: CutQuotaLedgerRecord[]): void {
    if (scope.role !== 'ADMIN') {
      throw new Error('FORBIDDEN_ROLE: Cut Quota Ledger export is restricted to ADMIN')
    }
    const headers = [
      'Transaction ID',
      'Thời gian (UTC+7)',
      'Username',
      'User ID',
      'Đại lý',
      'Dealer ID',
      'Loại giao dịch',
      'Số dư trước',
      'Biến động',
      'Số dư sau',
      'Cutting Job ID',
      'Người thực hiện',
      'Trạng thái',
      'Ghi chú',
    ]
    const rows = records.map(r => [
      r.id,
      formatVietnamDateTime(r.createdAt),
      r.username ?? '',
      r.userId ?? '',
      r.dealerName ?? '',
      r.dealerId ?? '',
      r.transactionType,
      r.balanceBefore,
      r.delta,
      r.balanceAfter,
      r.cutJobId ?? '',
      r.createdBy ?? '',
      r.status,
      r.notes ?? '',
    ])
    triggerCsvDownload(`pcut-credit-ledger-${Date.now()}.csv`, buildCsvContent(headers, rows))
  },

  exportShareActivityCsv(scope: ActivityScope, records: AdminShareActivity[]): void {
    if (scope.role !== 'ADMIN') {
      throw new Error('FORBIDDEN_ROLE: Share Activity export is restricted to ADMIN')
    }
    const headers = [
      'ID',
      'Thời gian (UTC+7)',
      'Share ID',
      'Loại chia sẻ',
      'File ID',
      'Tên file SVG',
      'Hành động',
      'Username',
      'Vai trò',
      'Đại lý',
      'Client nguồn',
      'Client nhận',
      'Kết quả',
      'HTTP Status',
      'IP',
      'Request ID',
    ]
    const rows = records.map(r => [
      r.id,
      formatVietnamDateTime(r.timestamp),
      r.shareId,
      r.shareType,
      r.fileId ?? '',
      r.fileName ?? '',
      r.action,
      r.actorUsername ?? '',
      r.actorRole ?? '',
      r.dealerName ?? '',
      r.clientSource ?? '',
      r.clientRecipient ?? '',
      r.result,
      r.httpStatus ?? '',
      r.clientIp ?? '',
      r.requestId ?? '',
    ])
    triggerCsvDownload(`pcut-svg-share-activity-${Date.now()}.csv`, buildCsvContent(headers, rows))
  },

  exportUserFilesV2Csv(scope: ActivityScope, records: UserSavedFile[]): void {
    if (scope.role !== 'ADMIN' && scope.role !== 'AGENT') {
      throw new Error('FORBIDDEN_ROLE')
    }
    const isAdmin = scope.role === 'ADMIN'
    const headers = [
      'File ID',
      'Thời gian tạo (UTC+7)',
      'Cập nhật gần nhất (UTC+7)',
      'Tên file SVG',
      'Tên gốc',
      'Danh mục',
      'Người tạo',
      ...(isAdmin ? ['Đại lý'] : []),
      'Trạng thái',
    ]
    const rows = records.map(r => [
      r.id,
      formatVietnamDateTime(r.createdAt),
      r.updatedAt ? formatVietnamDateTime(r.updatedAt) : '',
      r.fileName,
      r.originalFileName ?? '',
      r.category?.name ?? '',
      r.createdBy?.username ?? '',
      ...(isAdmin ? [r.dealer?.name ?? ''] : []),
      r.status,
    ])
    const prefix = isAdmin ? 'pcut-v2-files' : `pcut-dealer-${scope.dealerId ?? 'own'}-v2-files`
    triggerCsvDownload(`${prefix}-${Date.now()}.csv`, buildCsvContent(headers, rows))
  },

  async exportLoginHistoryServerCsv(
    scope: ActivityScope,
    params: {
      q?: string
      username?: string
      userId?: number
      dealerId?: number
      clientType?: string
      eventType?: string
      result?: string
      from?: string
      to?: string
    },
    signal?: AbortSignal
  ): Promise<void> {
    if (scope.role !== 'ADMIN' && scope.role !== 'AGENT') {
      throw new Error('FORBIDDEN_ROLE')
    }
    const isAdmin = scope.role === 'ADMIN'
    const cleanParams: Record<string, unknown> = {}
    Object.entries({
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    }).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
        cleanParams[key] = val
      }
    })
    const response = await axiosClient.get(API_ENDPOINTS.SESSIONS_LOGIN_HISTORY_EXPORT, {
      params: cleanParams,
      responseType: 'blob',
      signal,
    })
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const prefix = isAdmin ? 'pcut-login-session-history' : `pcut-dealer-${scope.dealerId ?? 'own'}-login-history`
    link.setAttribute('download', `${prefix}-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },

  exportDevicesActivityCsv(scope: ActivityScope, records: SystemDevice[]): void {
    if (scope.role !== 'ADMIN' && scope.role !== 'AGENT') {
      throw new Error('FORBIDDEN_ROLE')
    }
    const isAdmin = scope.role === 'ADMIN'
    const headers = [
      'Device Reg ID',
      'Username',
      'Họ tên',
      ...(isAdmin ? ['Đại lý', 'Dealer ID'] : []),
      'Thiết bị',
      'Nền tảng',
      'Client',
      'IP gần nhất',
      'Đăng nhập gần nhất (UTC+7)',
      'Đăng xuất gần nhất (UTC+7)',
      'Hoạt động gần nhất (UTC+7)',
      'Cấp phép thiết bị',
      'Trạng thái phiên',
      'Hiện diện',
    ]
    const rows = records.map(r => [
      r.deviceRegId,
      r.username ?? '',
      r.fullName ?? '',
      ...(isAdmin ? [r.dealerName ?? '', r.dealerId ?? ''] : []),
      r.deviceName ?? '',
      r.platform ?? '',
      r.clientType ?? 'CUTTING_APP',
      r.lastIp ?? '',
      r.lastLoginAt ? formatVietnamDateTime(r.lastLoginAt) : 'Chưa ghi nhận đăng nhập',
      r.lastLogoutAt ? formatVietnamDateTime(r.lastLogoutAt) : '',
      formatVietnamDateTime(r.lastSeenAt),
      r.deviceStatus ?? r.status ?? '',
      r.sessionStatus ?? 'UNKNOWN',
      r.presenceStatus ?? 'UNKNOWN',
    ])
    const prefix = isAdmin ? 'pcut-devices-activity' : `pcut-dealer-${scope.dealerId ?? 'own'}-devices`
    triggerCsvDownload(`${prefix}-${Date.now()}.csv`, buildCsvContent(headers, rows))
  },

  async exportCutHistoryV2ServerCsv(
    scope: ActivityScope,
    params: {
      dealerId?: number
      userId?: number
      username?: string
      outcome?: string
      status?: string
      q?: string
      from?: string
      to?: string
    },
    signal?: AbortSignal
  ): Promise<void> {
    if (scope.role !== 'ADMIN' && scope.role !== 'AGENT') {
      throw new Error('FORBIDDEN_ROLE')
    }
    const isAdmin = scope.role === 'ADMIN'
    const cleanParams: Record<string, unknown> = {}
    Object.entries({
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    }).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
        cleanParams[key] = val
      }
    })
    const response = await axiosClient.get(API_ENDPOINTS.V2_CUT_HISTORY_EXPORT, {
      params: cleanParams,
      responseType: 'blob',
      signal,
    })
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const prefix = isAdmin ? 'pcut-lich-su-cat' : `pcut-dealer-${scope.dealerId ?? 'own'}-lich-su-cat`
    link.setAttribute('download', `${prefix}-${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },
}
