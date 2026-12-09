import { AuditLogV2Record, AuditLogV2Stats } from './auditV2'
import { AdminShareActivity, AdminShareStats } from './adminShare'
import { UserSavedFile } from './userSavedFile'
import { User } from './user'
import {
  DeviceStats,
  LoginSessionEvent,
  SessionSummaryV2,
  SystemDevice,
  UserSessionDetailV2,
} from './device'
import type { DeviceStatus, PresenceStatus, SessionStatus } from './auth'
import { DealerStats } from './dealer'
import { PageResponse } from './common'

export type DatePresetKey =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last7days'
  | 'last30days'
  | 'thisMonth'
  | 'lastMonth'
  | 'custom'

export type ActivityTabKey =
  | 'overview'
  | 'all'
  | 'svg'
  | 'transactions'
  | 'logins'
  | 'logo'

export interface ActivityScope {
  role: 'ADMIN' | 'AGENT' | 'USER'
  userId: number
  username: string
  dealerId?: number
  dealerName?: string
  dealerCode?: string
}

export interface ActivityFilterState {
  datePreset: DatePresetKey
  from?: string
  to?: string
  keyword?: string
  dealerId?: number
  userId?: number
  username?: string
  activityCategory?: 'ALL' | 'SVG_OPEN' | 'CUT_JOB' | 'CREDIT_ADD' | 'CREDIT_DEDUCT' | 'CREDIT_REFUND' | 'LOGIN' | 'API_V2'
  httpMethod?: string
  status?: string // ALL | SUCCESS | FAIL | REFUNDED
  transactionType?: string // ALLOCATE | CONSUME | REFUND | ADJUST
  shareAction?: string // CREATE | VERIFY | PREVIEW | DOWNLOAD | REVOKE | EXPIRE
  sortBy?: string
  sortDirection?: 'ASC' | 'DESC'
  clientType?: string
  eventType?: string
  presenceStatus?: PresenceStatus | 'ALL'
  sessionStatus?: SessionStatus | 'ALL'
  deviceStatus?: DeviceStatus | 'ALL'
}

export interface CutQuotaLedgerRecord {
  id: number
  dealerId?: number | null
  dealerName?: string | null
  userId?: number | null
  username?: string | null
  transactionType: 'ALLOCATE' | 'CONSUME' | 'REFUND' | 'ADJUST' | string
  delta: number
  balanceBefore: number
  balanceAfter: number
  cutJobId?: number | null
  idempotencyKey?: string | null
  requestId?: string | null
  status: string
  ipAddress?: string | null
  notes?: string | null
  createdBy?: string | null
  createdAt: string
}

export interface CutQuotaStatsRecord {
  totalAllocatedCuts: number
  totalConsumedCuts: number
  totalRemainingCuts: number
  totalSuccessCuts: number
  totalFailedCuts: number
  totalRefundedCuts: number
  totalAdjustedCuts: number
  totalDealersWithQuota: number
}

export interface DealerCutQuotaRecord {
  id: number
  dealerId: number
  dealerName: string
  dealerCode: string
  allocatedCuts: number
  consumedCuts: number
  remainingCuts: number
  successCuts: number
  failedCuts: number
  refundedCuts: number
  adjustedCuts: number
  updatedAt?: string | null
}

export interface ActivityOverviewData {
  scope: 'GLOBAL' | 'DEALER'
  dealerName?: string | null
  dealerCode?: string | null
  totalUsers: number | null
  totalUsersActiveLogin: number | null
  totalDealers: number | null
  activeDealers: number | null
  deviceStats: DeviceStats | null
  sessionSummary?: SessionSummaryV2 | null
  auditV2Stats: AuditLogV2Stats | null
  cutQuotaStats: CutQuotaStatsRecord | null
  shareStats: AdminShareStats | null
  v2SavedFilesCount: number | null
  /** Missing backend API V2 metrics are explicitly null (never defaulted to 0) */
  totalCutJobs: number | null
  totalSvgOpens: number | null
  partialErrors?: string[]
}

export type ActivityDrawerItem =
  | { kind: 'AUDIT_V2'; data: AuditLogV2Record }
  | { kind: 'CREDIT_LEDGER'; data: CutQuotaLedgerRecord }
  | { kind: 'SHARE_ACTIVITY'; data: AdminShareActivity }
  | { kind: 'USER_FILE_V2'; data: UserSavedFile }
  | { kind: 'USER_LOGIN'; data: User }
  | { kind: 'DEVICE_ACTIVITY'; data: SystemDevice }
  | { kind: 'SESSION_EVENT'; data: LoginSessionEvent }

export type {
  AuditLogV2Record,
  AuditLogV2Stats,
  AdminShareActivity,
  AdminShareStats,
  UserSavedFile,
  User,
  SystemDevice,
  DeviceStats,
  DealerStats,
  PageResponse,
  LoginSessionEvent,
  SessionSummaryV2,
  UserSessionDetailV2,
  PresenceStatus,
  SessionStatus,
  DeviceStatus,
}
