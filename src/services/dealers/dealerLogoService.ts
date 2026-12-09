import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import { DealerLogoEvent, DealerLogoMetadata } from '@/types/dealer'
import { PageResponse } from '@/types/common'

export const dealerLogoService = {
  // --- Dealer Self-Service (AGENT) ---
  getMyLogo: async (signal?: AbortSignal): Promise<DealerLogoMetadata> => {
    const res = await axiosClient.get<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ME_LOGO, { signal })
    return res.data
  },

  uploadMyLogo: async (file: File): Promise<DealerLogoMetadata> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await axiosClient.post<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ME_LOGO, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  updateMyLogo: async (file: File): Promise<DealerLogoMetadata> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await axiosClient.put<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ME_LOGO, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  deleteMyLogo: async (): Promise<DealerLogoMetadata> => {
    const res = await axiosClient.delete<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ME_LOGO)
    return res.data
  },

  fetchMyLogoBlob: async (
    options?: { download?: boolean; version?: number; signal?: AbortSignal }
  ): Promise<Blob> => {
    const res = await axiosClient.get<Blob>(API_ENDPOINTS.DEALER_ME_LOGO_FILE, {
      params: {
        download: options?.download ?? false,
        v: options?.version,
      },
      responseType: 'blob',
      signal: options?.signal,
    })
    return res.data
  },

  getMyLogoHistory: async (
    page = 0,
    size = 10,
    signal?: AbortSignal
  ): Promise<PageResponse<DealerLogoEvent>> => {
    const res = await axiosClient.get<PageResponse<DealerLogoEvent>>(API_ENDPOINTS.DEALER_ME_LOGO_HISTORY, {
      params: { page, size },
      signal,
    })
    return res.data
  },

  // --- Admin Management (ADMIN) ---
  getDealerLogo: async (dealerId: number, signal?: AbortSignal): Promise<DealerLogoMetadata> => {
    const res = await axiosClient.get<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ADMIN_LOGO(dealerId), {
      signal,
    })
    return res.data
  },

  uploadDealerLogo: async (dealerId: number, file: File): Promise<DealerLogoMetadata> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await axiosClient.post<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ADMIN_LOGO(dealerId), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  updateDealerLogo: async (dealerId: number, file: File): Promise<DealerLogoMetadata> => {
    const formData = new FormData()
    formData.append('file', file)
    const res = await axiosClient.put<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ADMIN_LOGO(dealerId), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  deleteDealerLogo: async (dealerId: number): Promise<DealerLogoMetadata> => {
    const res = await axiosClient.delete<DealerLogoMetadata>(API_ENDPOINTS.DEALER_ADMIN_LOGO(dealerId))
    return res.data
  },

  fetchDealerLogoBlob: async (
    dealerId: number,
    options?: { download?: boolean; version?: number; signal?: AbortSignal }
  ): Promise<Blob> => {
    const res = await axiosClient.get<Blob>(API_ENDPOINTS.DEALER_ADMIN_LOGO_FILE(dealerId), {
      params: {
        download: options?.download ?? false,
        v: options?.version,
      },
      responseType: 'blob',
      signal: options?.signal,
    })
    return res.data
  },

  getDealerLogoHistory: async (
    dealerId: number,
    page = 0,
    size = 10,
    signal?: AbortSignal
  ): Promise<PageResponse<DealerLogoEvent>> => {
    const res = await axiosClient.get<PageResponse<DealerLogoEvent>>(
      API_ENDPOINTS.DEALER_ADMIN_LOGO_HISTORY(dealerId),
      { params: { page, size }, signal }
    )
    return res.data
  },

  getLogoHistory: async (
    params: { dealerId?: number; action?: string; page?: number; size?: number },
    signal?: AbortSignal
  ): Promise<PageResponse<DealerLogoEvent>> => {
    const res = await axiosClient.get<PageResponse<DealerLogoEvent>>(API_ENDPOINTS.DEALER_LOGO_HISTORY, {
      params,
      signal,
    })
    return res.data
  },

  triggerBlobDownload: (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },
}
