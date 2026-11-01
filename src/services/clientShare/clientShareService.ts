import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  ClientShareItem,
  CreateClientShareRequest,
  VerifyClientShareResponse,
  ClientShareListParams,
  ClientShareListResponse,
} from '@/types/clientShare'

export const clientShareService = {
  create: async (data: CreateClientShareRequest): Promise<ClientShareItem> => {
    const response = await axiosClient.post<ClientShareItem>(API_ENDPOINTS.CLIENT_SHARES, data)
    return response.data
  },

  list: async (params?: ClientShareListParams): Promise<ClientShareListResponse> => {
    const response = await axiosClient.get<ClientShareListResponse>(API_ENDPOINTS.CLIENT_SHARES, { params })
    return response.data
  },

  getDetail: async (shareId: string): Promise<ClientShareItem> => {
    const response = await axiosClient.get<ClientShareItem>(API_ENDPOINTS.CLIENT_SHARE_DETAIL(shareId))
    return response.data
  },

  revoke: async (shareId: string, reason?: string): Promise<ClientShareItem> => {
    const response = await axiosClient.delete<ClientShareItem>(
      API_ENDPOINTS.CLIENT_SHARE_REVOKE(shareId),
      { data: { reason } }
    )
    return response.data
  },

  verify: async (shareId: string, password: string): Promise<VerifyClientShareResponse> => {
    const response = await axiosClient.post<VerifyClientShareResponse>(
      API_ENDPOINTS.CLIENT_SHARE_VERIFY(shareId),
      { password }
    )
    return response.data
  },

  previewBlobUrl: async (shareId: string, shareToken: string): Promise<string> => {
    const response = await axiosClient.get<Blob>(
      API_ENDPOINTS.CLIENT_SHARE_PREVIEW(shareId),
      {
        headers: { 'X-Share-Token': shareToken },
        responseType: 'blob',
      }
    )
    return URL.createObjectURL(response.data)
  },

  download: async (shareId: string, shareToken: string, fileName?: string): Promise<void> => {
    const response = await axiosClient.get<Blob>(
      API_ENDPOINTS.CLIENT_SHARE_DOWNLOAD(shareId),
      {
        headers: { 'X-Share-Token': shareToken },
        responseType: 'blob',
      }
    )
    const blob = response.data
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName || `${shareId}.svg`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },
}
