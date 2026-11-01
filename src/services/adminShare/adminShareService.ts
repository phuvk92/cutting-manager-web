import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  AdminShareItem,
  AdminShareStats,
  AdminShareActivity,
  AdminShareFilterParams,
  AdminShareActivityFilterParams,
} from '@/types/adminShare'
import { PageResponse } from '@/types/common'

export const adminShareService = {
  async list(params?: AdminShareFilterParams): Promise<PageResponse<AdminShareItem>> {
    const res = await axiosClient.get<PageResponse<AdminShareItem>>(API_ENDPOINTS.ADMIN_SHARES, {
      params,
    })
    return res.data
  },

  async getDetail(shareId: string): Promise<AdminShareItem> {
    const res = await axiosClient.get<AdminShareItem>(API_ENDPOINTS.ADMIN_SHARE_DETAIL(shareId))
    return res.data
  },

  async getHistory(shareId: string): Promise<AdminShareActivity[]> {
    const res = await axiosClient.get<AdminShareActivity[]>(API_ENDPOINTS.ADMIN_SHARE_HISTORY(shareId))
    return res.data
  },

  async listActivityHistory(
    params?: AdminShareActivityFilterParams
  ): Promise<PageResponse<AdminShareActivity>> {
    const res = await axiosClient.get<PageResponse<AdminShareActivity>>(
      API_ENDPOINTS.ADMIN_SHARE_ACTIVITY_HISTORY,
      { params }
    )
    return res.data
  },

  async getStatistics(): Promise<AdminShareStats> {
    const res = await axiosClient.get<AdminShareStats>(API_ENDPOINTS.ADMIN_SHARE_STATISTICS)
    return res.data
  },

  async revoke(shareId: string, reason?: string): Promise<AdminShareItem> {
    const res = await axiosClient.post<AdminShareItem>(
      API_ENDPOINTS.ADMIN_SHARE_REVOKE(shareId),
      { reason }
    )
    return res.data
  },
}
