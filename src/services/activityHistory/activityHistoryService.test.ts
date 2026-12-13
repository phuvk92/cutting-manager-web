import { beforeEach, describe, expect, it, vi } from 'vitest'
import rawServiceSrc from './activityHistoryService.ts?raw'
import rawExportSrc from './activityExportService.ts?raw'
import { activityHistoryService } from './activityHistoryService'
import {
  clearActivityCache,
  ensureActiveScope,
  getCachedValue,
  getSessionEpoch,
  setCachedValue,
} from './activityCache'
import { axiosClient } from '@/services/api/axiosClient'
import { ActivityScope } from '@/types/activityHistory'

const adminScope: ActivityScope = {
  role: 'ADMIN',
  userId: 1,
  username: 'admin',
}

const agentScope: ActivityScope = {
  role: 'AGENT',
  userId: 10,
  username: 'agent1',
  dealerId: 99,
}

const userScope: ActivityScope = {
  role: 'USER',
  userId: 20,
  username: 'user1',
  dealerId: 99,
}

describe('activityHistoryService & tenant isolation', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearActivityCache()
  })

  it('never calls any API V1 endpoints in activityHistory services or features', () => {
    const stripComments = (src: string) =>
      src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

    const serviceSrc = stripComments(rawServiceSrc)
    const exportSrc = stripComments(rawExportSrc)
    for (const content of [serviceSrc, exportSrc]) {
      expect(content).not.toMatch(/\/v1\//)
      expect(content).not.toMatch(/AUDIT_LOGS_LEGACY/)
      expect(content).not.toMatch(/\/audit-logs/)
    }
  })

  it('blocks AGENT and USER from calling ADMIN-only endpoints', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get')
    for (const scope of [agentScope, userScope]) {
      await expect(activityHistoryService.getAuditV2Logs(scope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
      await expect(activityHistoryService.getAuditV2Stats(scope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
      await expect(activityHistoryService.getCutQuotaLedger(scope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
      await expect(activityHistoryService.getCutQuotaStats(scope)).rejects.toThrow(/FORBIDDEN_ROLE/)
      await expect(activityHistoryService.getShareActivityHistory(scope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
      await expect(activityHistoryService.getDealersForFilter(scope)).rejects.toThrow(/FORBIDDEN_ROLE/)
    }
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('routes AGENT getUserFilesV2 to /agent/v2/user-files and strips cross-dealer dealerId', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 },
    } as never)

    await activityHistoryService.getUserFilesV2(agentScope, { dealerId: 999, page: 0, size: 20 })
    expect(getSpy).toHaveBeenCalledTimes(1)
    const [url, config] = getSpy.mock.calls[0]
    expect(url).toBe('/agent/v2/user-files')
    expect((config as { params?: Record<string, unknown> })?.params?.dealerId).toBeUndefined()

    await activityHistoryService.getUserFilesV2(adminScope, { dealerId: 12, page: 0, size: 20 })
    const [adminUrl, adminConfig] = getSpy.mock.calls[1]
    expect(adminUrl).toBe('/admin/v2/user-files')
    expect((adminConfig as { params?: Record<string, unknown> })?.params?.dealerId).toBe(12)
  })

  it('clears cache and bumps sessionEpoch on tenant/session transition', () => {
    const before = getSessionEpoch()
    setCachedValue('1:ADMIN:global', 'k1', { total: 10 })
    expect(getSessionEpoch()).toBe(before + 1)
    expect(getCachedValue('1:ADMIN:global', 'k1')).toEqual({ total: 10 })

    // Switching scope clears store and bumps epoch
    expect(getCachedValue('10:AGENT:99', 'k1')).toBeNull()
    expect(getSessionEpoch()).toBe(before + 2)

    ensureActiveScope('10:AGENT:99')
    expect(getSessionEpoch()).toBe(before + 2)

    clearActivityCache()
    expect(getSessionEpoch()).toBe(before + 3)
    expect(getCachedValue('1:ADMIN:global', 'k1')).toBeNull()
  })

  it('strips cross-dealer dealerId for AGENT on session V2 endpoints and permits ADMIN dealerId', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 },
    } as never)

    await activityHistoryService.getLoginSessionHistory(agentScope, { dealerId: 777, page: 0, size: 20 })
    expect(getSpy).toHaveBeenCalledWith('/v2/sessions/login-history', expect.objectContaining({
      params: expect.not.objectContaining({ dealerId: 777 }),
    }))

    await activityHistoryService.getLoginSessionHistory(adminScope, { dealerId: 55, page: 0, size: 20 })
    expect(getSpy).toHaveBeenCalledWith('/v2/sessions/login-history', expect.objectContaining({
      params: expect.objectContaining({ dealerId: 55 }),
    }))

    await activityHistoryService.getSessionSummary(agentScope, 777)
    expect(getSpy).toHaveBeenCalledWith('/v2/sessions/summary', expect.objectContaining({
      params: undefined,
    }))

    await activityHistoryService.getUserSessionDetail(agentScope, 20)
    expect(getSpy).toHaveBeenCalledWith('/v2/sessions/users/20', expect.any(Object))
  })

  it('routes getDealerLogoHistory per role and strips cross-dealer dealerId for AGENT', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 },
    } as never)

    await activityHistoryService.getDealerLogoHistory(agentScope, { dealerId: 777, action: 'DEALER_LOGO_UPDATED', page: 0, size: 15 })
    expect(getSpy).toHaveBeenCalledWith('/v2/dealers/me/logo/history', expect.objectContaining({
      params: expect.not.objectContaining({ dealerId: 777 }),
    }))

    await activityHistoryService.getDealerLogoHistory(adminScope, { dealerId: 12, page: 0, size: 15 })
    expect(getSpy).toHaveBeenCalledWith('/v2/dealers/logo-history', expect.objectContaining({
      params: expect.objectContaining({ dealerId: 12 }),
    }))

    await expect(activityHistoryService.getDealerLogoHistory(userScope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
  })

  it('routes getCutHistoryV2 & getCutHistoryStatsV2 to /v2/cut-history and strips dealerId for AGENT', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValue({
      data: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 },
    } as never)

    await activityHistoryService.getCutHistoryV2(agentScope, { dealerId: 999, page: 0, size: 20 })
    expect(getSpy).toHaveBeenCalledWith('/v2/cut-history', expect.objectContaining({
      params: expect.not.objectContaining({ dealerId: 999 }),
    }))

    await activityHistoryService.getCutHistoryStatsV2(agentScope, { dealerId: 999 })
    expect(getSpy).toHaveBeenCalledWith('/v2/cut-history/stats', expect.objectContaining({
      params: expect.not.objectContaining({ dealerId: 999 }),
    }))

    await activityHistoryService.getCutHistoryV2(adminScope, { dealerId: 12, outcome: 'RECUT', page: 0, size: 20 })
    expect(getSpy).toHaveBeenCalledWith('/v2/cut-history', expect.objectContaining({
      params: expect.objectContaining({ dealerId: 12, outcome: 'RECUT' }),
    }))

    await expect(activityHistoryService.getCutHistoryV2(userScope, {})).rejects.toThrow(/FORBIDDEN_ROLE/)
  })
})
