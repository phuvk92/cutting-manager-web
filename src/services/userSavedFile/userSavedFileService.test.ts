import { describe, it, expect, vi, beforeEach } from 'vitest'
import { API_ENDPOINTS } from '@/constants/api'

let currentRole: 'ADMIN' | 'AGENT' | 'USER' = 'ADMIN'

vi.mock('@/stores/authStore', () => ({
  useAuthStore: {
    getState: () => ({
      user: {
        id: 1,
        username: 'tester',
        role: currentRole,
      },
    }),
  },
}))

vi.mock('@/services/api/axiosClient', () => ({
  axiosClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

import { userSavedFileService } from './userSavedFileService'
import { axiosClient } from '@/services/api/axiosClient'

const mockGet = vi.mocked(axiosClient.get)
const mockPost = vi.mocked(axiosClient.post)
const mockDelete = vi.mocked(axiosClient.delete)

describe('API_ENDPOINTS user-files V2', () => {
  it('declares all internal, admin, and agent user-files endpoints under /v2/user-files', () => {
    expect(API_ENDPOINTS.ADMIN_USER_FILES).toBe('/admin/v2/user-files')
    expect(API_ENDPOINTS.AGENT_USER_FILES).toBe('/agent/v2/user-files')
    expect(API_ENDPOINTS.INTERNAL_USER_FILES).toBe('/internal/v2/user-files')

    expect(API_ENDPOINTS.ADMIN_USER_FILE_DETAIL(42)).toBe('/admin/v2/user-files/42')
    expect(API_ENDPOINTS.ADMIN_USER_FILE_DOWNLOAD(42)).toBe('/admin/v2/user-files/42/download')
    expect(API_ENDPOINTS.ADMIN_USER_FILE_PREVIEW(42)).toBe('/admin/v2/user-files/42/preview')
    expect(API_ENDPOINTS.ADMIN_USER_FILE_SHARES(42)).toBe('/admin/v2/user-files/42/shares')
    expect(API_ENDPOINTS.ADMIN_USER_FILE_REVOKE_SHARE(42, 9)).toBe('/admin/v2/user-files/42/shares/9')

    expect(API_ENDPOINTS.AGENT_USER_FILE_DETAIL(42)).toBe('/agent/v2/user-files/42')

    expect(API_ENDPOINTS.INTERNAL_USER_FILE_DETAIL(42)).toBe('/internal/v2/user-files/42')
    expect(API_ENDPOINTS.INTERNAL_USER_FILE_DOWNLOAD(42)).toBe('/internal/v2/user-files/42/download')
    expect(API_ENDPOINTS.INTERNAL_USER_FILE_PREVIEW(42)).toBe('/internal/v2/user-files/42/preview')
    expect(API_ENDPOINTS.INTERNAL_USER_FILE_SHARES(42)).toBe('/internal/v2/user-files/42/shares')
    expect(API_ENDPOINTS.INTERNAL_USER_FILE_REVOKE_SHARE(42, 9)).toBe('/internal/v2/user-files/42/shares/9')
  })
})

describe('userSavedFileService V2 routing by role', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGet.mockResolvedValue({ data: {} } as any)
    mockPost.mockResolvedValue({ data: {} } as any)
    mockDelete.mockResolvedValue({ data: undefined } as any)
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-url'),
      revokeObjectURL: vi.fn(),
    })
  })

  it('routes ADMIN requests to /admin/v2/user-files endpoints', async () => {
    currentRole = 'ADMIN'

    await userSavedFileService.list({ page: 0, size: 20 })
    expect(mockGet).toHaveBeenLastCalledWith('/admin/v2/user-files', { params: { page: 0, size: 20 } })

    await userSavedFileService.getDetail(101)
    expect(mockGet).toHaveBeenLastCalledWith('/admin/v2/user-files/101')

    await userSavedFileService.getPreviewBlobUrl(101)
    expect(mockGet).toHaveBeenLastCalledWith('/admin/v2/user-files/101/preview', { responseType: 'blob' })

    await userSavedFileService.getShares(101)
    expect(mockGet).toHaveBeenLastCalledWith('/admin/v2/user-files/101/shares')

    await userSavedFileService.share(101, 22)
    expect(mockPost).toHaveBeenLastCalledWith('/admin/v2/user-files/101/shares', { userId: 22 })

    await userSavedFileService.revokeShare(101, 22)
    expect(mockDelete).toHaveBeenLastCalledWith('/admin/v2/user-files/101/shares/22')
  })

  it('routes AGENT requests to /agent/v2/user-files endpoints', async () => {
    currentRole = 'AGENT'

    await userSavedFileService.list({ keyword: 'test' })
    expect(mockGet).toHaveBeenLastCalledWith('/agent/v2/user-files', { params: { keyword: 'test' } })

    await userSavedFileService.getDetail(101)
    expect(mockGet).toHaveBeenLastCalledWith('/agent/v2/user-files/101')
  })

  it('routes USER requests to /internal/v2/user-files endpoints without hardcoded V1 paths', async () => {
    currentRole = 'USER'

    await userSavedFileService.list({ page: 1 })
    expect(mockGet).toHaveBeenLastCalledWith('/internal/v2/user-files', { params: { page: 1 } })

    await userSavedFileService.getDetail(55)
    expect(mockGet).toHaveBeenLastCalledWith('/internal/v2/user-files/55')

    await userSavedFileService.getPreviewBlobUrl(55)
    expect(mockGet).toHaveBeenLastCalledWith('/internal/v2/user-files/55/preview', { responseType: 'blob' })

    await userSavedFileService.getShares(55)
    expect(mockGet).toHaveBeenLastCalledWith('/internal/v2/user-files/55/shares')

    await userSavedFileService.share(55, 88)
    expect(mockPost).toHaveBeenLastCalledWith('/internal/v2/user-files/55/shares', { userId: 88 })

    await userSavedFileService.revokeShare(55, 88)
    expect(mockDelete).toHaveBeenLastCalledWith('/internal/v2/user-files/55/shares/88')
  })
})
