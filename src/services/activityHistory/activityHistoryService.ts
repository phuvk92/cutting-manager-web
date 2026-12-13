import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  ActivityFilterState,
  ActivityOverviewData,
  ActivityScope,
  AdminShareActivity,
  AdminShareStats,
  AuditLogV2Record,
  AuditLogV2Stats,
  CutHistoryStatsV2,
  CutJobV2Record,
  CutQuotaLedgerRecord,
  CutQuotaStatsRecord,
  DealerCutQuotaRecord,
  DealerStats,
  DeviceStats,
  LoginSessionEvent,
  PageResponse,
  PresenceStatus,
  SessionSummaryV2,
  SessionStatus,
  SystemDevice,
  User,
  UserSavedFile,
  UserSessionDetailV2,
} from '@/types/activityHistory'
import { AuditLogV2Filter, AuditLogV2PageResponse } from '@/types/auditV2'
import { Dealer, DealerLogoEvent, DealerPackageResponse } from '@/types/dealer'
import { UserDevice, UserStats } from '@/types/user'
import {
  buildScopeKey,
  getCachedValue,
  getSessionEpoch,
  setCachedValue,
} from './activityCache'

function cleanParams(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  Object.entries(raw).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
      out[k] = v
    }
  })
  return out
}

function assertAdmin(scope: ActivityScope, actionName: string): void {
  if (scope.role !== 'ADMIN') {
    throw new Error(`FORBIDDEN_ROLE: ${actionName} requires ADMIN role`)
  }
}

function assertAdminOrAgent(scope: ActivityScope, actionName: string): void {
  if (scope.role !== 'ADMIN' && scope.role !== 'AGENT') {
    throw new Error(`FORBIDDEN_ROLE: ${actionName} requires ADMIN or AGENT role`)
  }
}

export const activityHistoryService = {
  /**
   * Audit Log V2 (ADMIN ONLY).
   * Strictly refuses to execute for AGENT/USER so Dealer Portal never calls /api/admin/audit/v2.
   */
  async getAuditV2Logs(
    scope: ActivityScope,
    params: AuditLogV2Filter,
    signal?: AbortSignal
  ): Promise<AuditLogV2PageResponse> {
    assertAdmin(scope, 'getAuditV2Logs')
    const query = cleanParams({ ...params })
    const res = await axiosClient.get<AuditLogV2PageResponse>(API_ENDPOINTS.AUDIT_V2_LIST, {
      params: query,
      signal,
    })
    return res.data
  },

  async getAuditV2ById(
    scope: ActivityScope,
    id: number | string,
    signal?: AbortSignal
  ): Promise<AuditLogV2Record> {
    assertAdmin(scope, 'getAuditV2ById')
    const res = await axiosClient.get<AuditLogV2Record>(API_ENDPOINTS.AUDIT_V2_DETAIL(id), {
      signal,
    })
    return res.data
  },

  async getAuditV2Stats(
    scope: ActivityScope,
    params: { from?: string; to?: string; clientId?: string; dealerId?: number },
    signal?: AbortSignal
  ): Promise<AuditLogV2Stats> {
    assertAdmin(scope, 'getAuditV2Stats')
    const query = cleanParams({ ...params })
    const res = await axiosClient.get<AuditLogV2Stats>(API_ENDPOINTS.AUDIT_V2_STATS, {
      params: query,
      signal,
    })
    return res.data
  },

  /**
   * Cut Quota Ledger & Stats (ADMIN ONLY — non-V1).
   * Dealer has NO backend ledger endpoint and /api/v1/quota/my-quota is V1 (strictly forbidden).
   */
  async getCutQuotaLedger(
    scope: ActivityScope,
    params: {
      dealerId?: number
      userId?: number
      transactionType?: string
      status?: string
      from?: string
      to?: string
      page?: number
      size?: number
      sortBy?: string
      sortDirection?: 'ASC' | 'DESC'
    },
    signal?: AbortSignal
  ): Promise<PageResponse<CutQuotaLedgerRecord>> {
    assertAdmin(scope, 'getCutQuotaLedger')
    const query = cleanParams({ ...params })
    const res = await axiosClient.get<PageResponse<CutQuotaLedgerRecord>>(
      API_ENDPOINTS.ADMIN_CUT_QUOTA_LEDGER,
      { params: query, signal }
    )
    return res.data
  },

  async getCutQuotaStats(
    scope: ActivityScope,
    dealerId?: number,
    signal?: AbortSignal
  ): Promise<CutQuotaStatsRecord> {
    assertAdmin(scope, 'getCutQuotaStats')
    const res = await axiosClient.get<CutQuotaStatsRecord>(API_ENDPOINTS.ADMIN_CUT_QUOTA_STATS, {
      params: dealerId !== undefined ? { dealerId } : undefined,
      signal,
    })
    return res.data
  },

  async getDealerCutQuota(
    scope: ActivityScope,
    dealerId: number,
    signal?: AbortSignal
  ): Promise<DealerCutQuotaRecord> {
    assertAdmin(scope, 'getDealerCutQuota')
    const res = await axiosClient.get<DealerCutQuotaRecord>(
      API_ENDPOINTS.ADMIN_CUT_QUOTA_DEALER(dealerId),
      { signal }
    )
    return res.data
  },

  /**
   * V2 Cut History (Lịch sử cắt thực tế từ app cắt):
   * - ADMIN: toàn hệ thống (hỗ trợ lọc dealerId, userId, username, outcome, status, q, from, to)
   * - AGENT: cách ly tuyệt đối theo đại lý của mình trên Backend (strip dealerId khi gọi từ client)
   */
  async getCutHistoryV2(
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
      page?: number
      size?: number
      sortBy?: string
      sortDirection?: 'ASC' | 'DESC'
    },
    signal?: AbortSignal
  ): Promise<PageResponse<CutJobV2Record>> {
    assertAdminOrAgent(scope, 'getCutHistoryV2')
    const isAdmin = scope.role === 'ADMIN'
    const safeParams = {
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    }
    const res = await axiosClient.get<PageResponse<CutJobV2Record>>(
      API_ENDPOINTS.V2_CUT_HISTORY,
      { params: cleanParams(safeParams), signal }
    )
    return res.data
  },

  async getCutHistoryStatsV2(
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
  ): Promise<CutHistoryStatsV2> {
    assertAdminOrAgent(scope, 'getCutHistoryStatsV2')
    const isAdmin = scope.role === 'ADMIN'
    const safeParams = {
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    }
    const res = await axiosClient.get<CutHistoryStatsV2>(
      API_ENDPOINTS.V2_CUT_HISTORY_STATS,
      { params: cleanParams(safeParams), signal }
    )
    return res.data
  },

  async getCutJobDetailV2(
    scope: ActivityScope,
    id: number,
    signal?: AbortSignal
  ): Promise<CutJobV2Record> {
    assertAdminOrAgent(scope, 'getCutJobDetailV2')
    const res = await axiosClient.get<CutJobV2Record>(
      API_ENDPOINTS.V2_CUT_HISTORY_DETAIL(id),
      { signal }
    )
    return res.data
  },

  /**
   * Admin Share Activity History (ADMIN ONLY).
   */
  async getShareActivityHistory(
    scope: ActivityScope,
    params: {
      shareId?: string
      fileId?: number
      action?: string
      result?: string
      keyword?: string
      from?: string
      to?: string
      page?: number
      size?: number
      sort?: string
    },
    signal?: AbortSignal
  ): Promise<PageResponse<AdminShareActivity>> {
    assertAdmin(scope, 'getShareActivityHistory')
    const query = cleanParams({ ...params })
    const res = await axiosClient.get<PageResponse<AdminShareActivity>>(
      API_ENDPOINTS.ADMIN_SHARE_ACTIVITY_HISTORY,
      { params: query, signal }
    )
    return res.data
  },

  async getShareStatistics(
    scope: ActivityScope,
    signal?: AbortSignal
  ): Promise<AdminShareStats> {
    assertAdmin(scope, 'getShareStatistics')
    const res = await axiosClient.get<AdminShareStats>(API_ENDPOINTS.ADMIN_SHARE_STATISTICS, {
      signal,
    })
    return res.data
  },

  /**
   * V2 Saved User SVG Files:
   * - ADMIN -> /api/admin/v2/user-files (optional dealerId, userId)
   * - AGENT -> /api/agent/v2/user-files (backend enforces own dealerId, never pass another dealerId)
   */
  async getUserFilesV2(
    scope: ActivityScope,
    params: {
      keyword?: string
      dealerId?: number
      userId?: number
      createdFrom?: string
      createdTo?: string
      status?: string
      page?: number
      size?: number
      sort?: string
    },
    signal?: AbortSignal
  ): Promise<PageResponse<UserSavedFile>> {
    assertAdminOrAgent(scope, 'getUserFilesV2')
    const isAdmin = scope.role === 'ADMIN'
    const endpoint = isAdmin ? API_ENDPOINTS.ADMIN_USER_FILES : API_ENDPOINTS.AGENT_USER_FILES
    const safeParams = {
      ...params,
      // Tenant isolation defense-in-depth: never send dealerId from Dealer Portal
      dealerId: isAdmin ? params.dealerId : undefined,
    }
    const res = await axiosClient.get<PageResponse<UserSavedFile>>(endpoint, {
      params: cleanParams(safeParams),
      signal,
    })
    return res.data
  },

  /**
   * Safe SVG Preview Blob URL for ADMIN V2 User Files (returns object URL, never rendered via innerHTML).
   */
  async getAdminUserFilePreviewBlobUrl(
    scope: ActivityScope,
    fileId: number,
    signal?: AbortSignal
  ): Promise<string> {
    assertAdmin(scope, 'getAdminUserFilePreviewBlobUrl')
    const res = await axiosClient.get(API_ENDPOINTS.ADMIN_USER_FILE_PREVIEW(fileId), {
      responseType: 'blob',
      signal,
    })
    return URL.createObjectURL(res.data)
  },

  /**
   * Users & Login Timestamps (ADMIN global, AGENT strictly scoped on Backend).
   */
  async getUsersActivity(
    scope: ActivityScope,
    params: {
      search?: string
      dealerId?: number
      role?: string
      enabled?: boolean
      presenceStatus?: PresenceStatus | 'ALL'
      sessionStatus?: SessionStatus | 'ALL'
      page?: number
      size?: number
      sortBy?: string
      sortDirection?: 'ASC' | 'DESC'
    },
    signal?: AbortSignal
  ): Promise<PageResponse<User>> {
    assertAdminOrAgent(scope, 'getUsersActivity')
    const isAdmin = scope.role === 'ADMIN'
    const query = cleanParams({
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    })
    const res = await axiosClient.get<PageResponse<User>>(API_ENDPOINTS.USERS_LIST, {
      params: query,
      signal,
    })
    return res.data
  },

  async getUserById(
    scope: ActivityScope,
    userId: number,
    signal?: AbortSignal
  ): Promise<User> {
    assertAdminOrAgent(scope, 'getUserById')
    const res = await axiosClient.get<User>(API_ENDPOINTS.USER_DETAIL(userId), { signal })
    return res.data
  },

  async getUserDevices(
    scope: ActivityScope,
    userId: number,
    signal?: AbortSignal
  ): Promise<UserDevice[]> {
    assertAdminOrAgent(scope, 'getUserDevices')
    const res = await axiosClient.get<UserDevice[]>(API_ENDPOINTS.USER_DEVICES(userId), { signal })
    return res.data
  },

  /**
   * Devices Activity (ADMIN global, AGENT strictly scoped on Backend).
   */
  async getDevicesActivity(
    scope: ActivityScope,
    params: {
      q?: string
      dealerId?: number
      status?: string
      presenceStatus?: PresenceStatus | 'ALL'
      sessionStatus?: SessionStatus | 'ALL'
      page?: number
      size?: number
      sortBy?: string
      sortDir?: string
    },
    signal?: AbortSignal
  ): Promise<PageResponse<SystemDevice>> {
    assertAdminOrAgent(scope, 'getDevicesActivity')
    const isAdmin = scope.role === 'ADMIN'
    const query = cleanParams({
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    })
    const res = await axiosClient.get<PageResponse<SystemDevice>>(API_ENDPOINTS.DEVICES, {
      params: query,
      signal,
    })
    return res.data
  },

  /**
   * Realtime Session & Presence Summary (API V2).
   * ADMIN can pass optional dealerId; AGENT is strictly scoped to own dealer on backend.
   */
  async getSessionSummary(
    scope: ActivityScope,
    dealerId?: number,
    signal?: AbortSignal
  ): Promise<SessionSummaryV2> {
    assertAdminOrAgent(scope, 'getSessionSummary')
    const isAdmin = scope.role === 'ADMIN'
    const res = await axiosClient.get<SessionSummaryV2>(API_ENDPOINTS.SESSIONS_SUMMARY, {
      params: isAdmin && dealerId !== undefined ? { dealerId } : undefined,
      signal,
    })
    return res.data
  },

  /**
   * Structured Login / Logout / Session / Device Event History (API V2).
   */
  async getLoginSessionHistory(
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
      page?: number
      size?: number
    },
    signal?: AbortSignal
  ): Promise<PageResponse<LoginSessionEvent>> {
    assertAdminOrAgent(scope, 'getLoginSessionHistory')
    const isAdmin = scope.role === 'ADMIN'
    const query = cleanParams({
      ...params,
      dealerId: isAdmin ? params.dealerId : undefined,
    })
    const res = await axiosClient.get<PageResponse<LoginSessionEvent>>(
      API_ENDPOINTS.SESSIONS_LOGIN_HISTORY,
      { params: query, signal }
    )
    return res.data
  },

  /**
   * Realtime Keycloak session & device state for a single user (API V2).
   */
  async getUserSessionDetail(
    scope: ActivityScope,
    userId: number,
    signal?: AbortSignal
  ): Promise<UserSessionDetailV2> {
    assertAdminOrAgent(scope, 'getUserSessionDetail')
    const res = await axiosClient.get<UserSessionDetailV2>(
      API_ENDPOINTS.SESSIONS_USER_DETAIL(userId),
      { signal }
    )
    return res.data
  },

  /**
   * Dealers list (ADMIN ONLY for dealer dropdown filter).
   */
  async getDealersForFilter(scope: ActivityScope, signal?: AbortSignal, forceRefresh = false): Promise<Dealer[]> {
    assertAdmin(scope, 'getDealersForFilter')
    const scopeKey = buildScopeKey(scope)
    if (!forceRefresh) {
      const cached = getCachedValue<Dealer[]>(scopeKey, 'dealers_all')
      if (cached) return cached
    }

    const epochAtStart = getSessionEpoch()
    const res = await axiosClient.get<Dealer[]>(API_ENDPOINTS.DEALERS_ALL, { signal })
    if (getSessionEpoch() === epochAtStart) {
      setCachedValue(scopeKey, 'dealers_all', res.data, 60_000)
    }
    return res.data
  },

  /**
   * Current Dealer package for AGENT portal (no admin calls).
   */
  async getMyDealerPackage(
    scope: ActivityScope,
    signal?: AbortSignal
  ): Promise<DealerPackageResponse | null> {
    assertAdminOrAgent(scope, 'getMyDealerPackage')
    const res = await axiosClient.get<DealerPackageResponse>(API_ENDPOINTS.DEALER_MY_PACKAGE, {
      signal,
    })
    return res.data
  },

  /**
   * Overview aggregation respecting Admin vs Dealer boundaries and real-data accuracy.
   * Never computes global stats from a single paginated page; never guesses missing numbers as 0.
   */
  async getOverview(
    scope: ActivityScope,
    filter: Pick<ActivityFilterState, 'from' | 'to' | 'dealerId'>,
    signal?: AbortSignal,
    forceRefresh = false
  ): Promise<ActivityOverviewData> {
    assertAdminOrAgent(scope, 'getOverview')
    const scopeKey = buildScopeKey(scope)
    const isAdmin = scope.role === 'ADMIN'
    const cacheKey = `overview:${isAdmin ? filter.dealerId ?? 'all' : 'own'}:${filter.from ?? ''}:${filter.to ?? ''}`
    if (!forceRefresh) {
      const cached = getCachedValue<ActivityOverviewData>(scopeKey, cacheKey)
      if (cached) return cached
    }

    const epochAtStart = getSessionEpoch()

    const partialErrors: string[] = []

    if (isAdmin) {
      const effectiveDealerId = filter.dealerId
      const [
        userStats,
        dealerStats,
        deviceStats,
        auditV2Stats,
        cutQuotaStats,
        shareStats,
        v2FilesPage,
        sessionSummary,
        cutHistoryStats,
      ] = await Promise.all([
        axiosClient
          .get<UserStats>(API_ENDPOINTS.USER_STATS, {
            params: cleanParams({ dealerId: effectiveDealerId }),
            signal,
          })
          .then(r => r.data)
          .catch(() => null),
        effectiveDealerId === undefined
          ? axiosClient
              .get<DealerStats>(API_ENDPOINTS.DEALER_STATS, { signal })
              .then(r => r.data)
              .catch(() => null)
          : Promise.resolve(null),
        effectiveDealerId === undefined
          ? axiosClient
              .get<DeviceStats>(API_ENDPOINTS.DEVICE_STATS, { signal })
              .then(r => r.data)
              .catch(() => null)
          : Promise.resolve(null),
        axiosClient
          .get<AuditLogV2Stats>(API_ENDPOINTS.AUDIT_V2_STATS, {
            params: cleanParams({ from: filter.from, to: filter.to, dealerId: effectiveDealerId }),
            signal,
          })
          .then(r => r.data)
          .catch(async err => {
            if (signal?.aborted) return null
            const status = err?.response?.status
            partialErrors.push(
              `/api/admin/audit/v2/stats lỗi HTTP ${status ?? 'ERR'} từ Backend (đã lấy tổng & tỷ lệ thực từ GET /api/admin/audit/v2; Top User/Endpoint cần sửa Backend)`
            )
            // Fallback to Specification-based V2 list count queries (100% real DB counts, no mock)
            try {
              const baseParams = cleanParams({
                from: filter.from,
                to: filter.to,
                dealerId: effectiveDealerId,
                page: 0,
                size: 1,
              })
              const [allP, okP, failP] = await Promise.all([
                axiosClient.get<AuditLogV2PageResponse>(API_ENDPOINTS.AUDIT_V2_LIST, {
                  params: baseParams,
                  signal,
                }),
                axiosClient.get<AuditLogV2PageResponse>(API_ENDPOINTS.AUDIT_V2_LIST, {
                  params: { ...baseParams, result: 'SUCCESS' },
                  signal,
                }),
                axiosClient.get<AuditLogV2PageResponse>(API_ENDPOINTS.AUDIT_V2_LIST, {
                  params: { ...baseParams, result: 'FAIL' },
                  signal,
                }),
              ])
              const totalRequests = allP.data.totalElements ?? 0
              const successCount = okP.data.totalElements ?? 0
              const failCount = failP.data.totalElements ?? 0
              const successRate =
                totalRequests > 0 ? Math.round((successCount * 1000) / totalRequests) / 10 : 100
              return {
                totalRequests,
                successCount,
                failCount,
                successRate,
                topEndpoints: [],
                topClients: [],
                topUsers: [],
              } satisfies AuditLogV2Stats
            } catch {
              return null
            }
          }),
        axiosClient
          .get<CutQuotaStatsRecord>(API_ENDPOINTS.ADMIN_CUT_QUOTA_STATS, {
            params: effectiveDealerId !== undefined ? { dealerId: effectiveDealerId } : undefined,
            signal,
          })
          .then(r => r.data)
          .catch(() => null),
        axiosClient
          .get<AdminShareStats>(API_ENDPOINTS.ADMIN_SHARE_STATISTICS, { signal })
          .then(r => r.data)
          .catch(() => null),
        axiosClient
          .get<PageResponse<UserSavedFile>>(API_ENDPOINTS.ADMIN_USER_FILES, {
            params: cleanParams({
              dealerId: effectiveDealerId,
              createdFrom: filter.from,
              createdTo: filter.to,
              page: 0,
              size: 1,
            }),
            signal,
          })
          .then(r => r.data)
          .catch(() => null),
        axiosClient
          .get<SessionSummaryV2>(API_ENDPOINTS.SESSIONS_SUMMARY, {
            params: effectiveDealerId !== undefined ? { dealerId: effectiveDealerId } : undefined,
            signal,
          })
          .then(r => r.data)
          .catch(() => null),
        axiosClient
          .get<CutHistoryStatsV2>(API_ENDPOINTS.V2_CUT_HISTORY_STATS, {
            params: cleanParams({ from: filter.from, to: filter.to, dealerId: effectiveDealerId }),
            signal,
          })
          .then(r => r.data)
          .catch(() => null),
      ])

      const result: ActivityOverviewData = {
        scope: 'GLOBAL',
        totalUsers: userStats ? userStats.total : null,
        totalUsersActiveLogin: sessionSummary ? sessionSummary.onlineUsers : null,
        totalDealers: dealerStats ? dealerStats.total : null,
        activeDealers: dealerStats ? dealerStats.active : null,
        deviceStats,
        sessionSummary,
        auditV2Stats,
        cutQuotaStats,
        shareStats,
        v2SavedFilesCount: v2FilesPage ? v2FilesPage.totalElements : null,
        totalCutJobs: cutHistoryStats ? cutHistoryStats.totalJobs : null,
        totalSvgOpens: null, // Missing Backend V2 endpoint for catalog SVG open events
        partialErrors,
      }

      if (getSessionEpoch() === epochAtStart && !signal?.aborted) {
        setCachedValue(scopeKey, cacheKey, result)
      }
      return result
    }

    // DEALER (AGENT) — Strictly own-dealer isolated endpoints only, ZERO admin endpoints, ZERO V1 endpoints
    const [userStats, deviceStats, myPackage, v2FilesPage, sessionSummary, cutHistoryStats] = await Promise.all([
      axiosClient
        .get<UserStats>(API_ENDPOINTS.USER_STATS, { signal })
        .then(r => r.data)
        .catch(() => null),
      axiosClient
        .get<DeviceStats>(API_ENDPOINTS.DEVICE_STATS, { signal })
        .then(r => r.data)
        .catch(() => null),
      axiosClient
        .get<DealerPackageResponse>(API_ENDPOINTS.DEALER_MY_PACKAGE, { signal })
        .then(r => r.data)
        .catch(() => null),
      axiosClient
        .get<PageResponse<UserSavedFile>>(API_ENDPOINTS.AGENT_USER_FILES, {
          params: cleanParams({
            createdFrom: filter.from,
            createdTo: filter.to,
            page: 0,
            size: 1,
          }),
          signal,
        })
        .then(r => r.data)
        .catch(() => null),
      axiosClient
        .get<SessionSummaryV2>(API_ENDPOINTS.SESSIONS_SUMMARY, { signal })
        .then(r => r.data)
        .catch(() => null),
      axiosClient
        .get<CutHistoryStatsV2>(API_ENDPOINTS.V2_CUT_HISTORY_STATS, {
          params: cleanParams({ from: filter.from, to: filter.to }),
          signal,
        })
        .then(r => r.data)
        .catch(() => null),
    ])

    const result: ActivityOverviewData = {
      scope: 'DEALER',
      dealerName: scope.dealerName || myPackage?.dealerName || null,
      dealerCode: scope.dealerCode || myPackage?.dealerCode || null,
      totalUsers: userStats ? userStats.total : null,
      totalUsersActiveLogin: sessionSummary ? sessionSummary.onlineUsers : null,
      totalDealers: null, // Hidden for Dealer
      activeDealers: null, // Hidden for Dealer
      deviceStats,
      sessionSummary,
      auditV2Stats: null, // BLOCKER: No Dealer Audit V2 API on Backend
      cutQuotaStats: null, // BLOCKER: No Dealer Cut Quota Ledger V2 API on Backend
      shareStats: null, // BLOCKER: Admin-only
      v2SavedFilesCount: v2FilesPage ? v2FilesPage.totalElements : null,
      totalCutJobs: cutHistoryStats ? cutHistoryStats.totalJobs : null,
      totalSvgOpens: null, // BLOCKER: No Dealer SVG Access Log V2 API on Backend
      partialErrors,
    }

    if (getSessionEpoch() === epochAtStart && !signal?.aborted) {
      setCachedValue(scopeKey, cacheKey, result)
    }
    return result
  },

  async getDealerLogoHistory(
    scope: ActivityScope,
    params: { dealerId?: number; action?: string; page?: number; size?: number },
    signal?: AbortSignal
  ): Promise<PageResponse<DealerLogoEvent>> {
    assertAdminOrAgent(scope, 'getDealerLogoHistory')
    if (scope.role === 'ADMIN') {
      const { data } = await axiosClient.get<PageResponse<DealerLogoEvent>>(
        API_ENDPOINTS.DEALER_LOGO_HISTORY,
        {
          params: cleanParams({
            dealerId: params.dealerId,
            action: params.action,
            page: params.page ?? 0,
            size: params.size ?? 20,
          }),
          signal,
        }
      )
      return data
    }

    const { data } = await axiosClient.get<PageResponse<DealerLogoEvent>>(
      API_ENDPOINTS.DEALER_ME_LOGO_HISTORY,
      {
        params: cleanParams({
          action: params.action,
          page: params.page ?? 0,
          size: params.size ?? 20,
        }),
        signal,
      }
    )
    return data
  },
}
