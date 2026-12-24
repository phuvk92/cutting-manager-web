import { describe, expect, it, vi, beforeEach } from 'vitest'
import { dealerPortalService } from './dealerPortalService'
import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'

vi.mock('@/services/api/axiosClient', () => ({
  axiosClient: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('dealerPortalService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls V2 dealer-portal overview endpoint cleanly', async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { dealer: { id: 1 } } })
    const res = await dealerPortalService.getOverview()
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_PORTAL_OVERVIEW, {
      signal: undefined,
    })
    expect(res.dealer.id).toBe(1)
  })

  it('passes report period param to V2 reports endpoint', async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { period: 'QUARTER', totalJobs: 12 } })
    const res = await dealerPortalService.getReports('QUARTER')
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_PORTAL_REPORTS, {
      params: { period: 'QUARTER' },
      signal: undefined,
    })
    expect(res.totalJobs).toBe(12)
  })

  it('updates and resets dealer branding via V2 endpoints', async () => {
    vi.mocked(axiosClient.put).mockResolvedValueOnce({ data: { customized: true, primaryColor: '#7C3AED' } })
    const updated = await dealerPortalService.updateMyBranding({ primaryColor: '#7C3AED' })
    expect(axiosClient.put).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_ME_BRANDING, {
      primaryColor: '#7C3AED',
    })
    expect(updated.customized).toBe(true)

    vi.mocked(axiosClient.delete).mockResolvedValueOnce({ data: { customized: false } })
    const reset = await dealerPortalService.resetMyBranding()
    expect(axiosClient.delete).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_ME_BRANDING)
    expect(reset.customized).toBe(false)
  })

  it('calls self session V2 and device revoke endpoints', async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { username: 'agent1', devices: [] } })
    const detail = await dealerPortalService.getMySessionDetail()
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.SESSIONS_ME, { signal: undefined })
    expect(detail.username).toBe('agent1')

    vi.mocked(axiosClient.delete).mockResolvedValueOnce({ data: { id: 9, status: 'REVOKED' } })
    await dealerPortalService.revokeMyDevice(9)
    expect(axiosClient.delete).toHaveBeenCalledWith(API_ENDPOINTS.SESSIONS_ME_DEVICE_REVOKE(9))
  })

  it('calls V2 dealer-portal workers and workshop devices endpoints', async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({
      data: {
        summary: { totalWorkers: 2, activeWorkers: 2, expiredWorkers: 0, expiringSoonWorkers: 0, lockedWorkers: 0, usedSeats: 2, maxSeats: 10, remainingSeats: 8 },
        workers: { content: [], totalElements: 0, totalPages: 0, page: 0, size: 20 },
      },
    })
    const res = await dealerPortalService.getWorkers({ search: 'tho', status: 'ACTIVE', page: 0, size: 20 })
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_PORTAL_WORKERS, {
      params: { search: 'tho', status: 'ACTIVE', page: 0, size: 20 },
      signal: undefined,
    })
    expect(res.summary.totalWorkers).toBe(2)

    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { content: [], totalElements: 0 } })
    await dealerPortalService.getWorkshopDevices({ status: 'ACTIVE', page: 0, size: 100 })
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_PORTAL_DEVICES, {
      params: { status: 'ACTIVE', page: 0, size: 100 },
      signal: undefined,
    })

    vi.mocked(axiosClient.get).mockResolvedValueOnce({
      data: { systemTemplateCount: 2, dealerTemplateCount: 1, usedStorageBytes: 2048, items: { content: [], totalElements: 0 } },
    })
    const lib = await dealerPortalService.getLibrary({ search: 'VF', page: 0, size: 20 })
    expect(axiosClient.get).toHaveBeenCalledWith(API_ENDPOINTS.DEALER_PORTAL_LIBRARY, {
      params: { search: 'VF', page: 0, size: 20 },
      signal: undefined,
    })
    expect(lib.dealerTemplateCount).toBe(1)
  })
})
