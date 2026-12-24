import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  DealerBrandingAssetSlot,
  DealerBrandingV2,
  DealerPlanV2,
  DealerPortalLibraryV2,
  DealerPortalOverviewV2,
  DealerPortalReportV2,
  DealerPortalWorkersV2,
  DealerReportPeriod,
  DealerWorkerFilterParams,
  UpdateDealerBrandingRequest,
} from '@/types/dealerPortal'
import { UserSessionDetailV2 } from '@/types/activityHistory'
import { PageResponse } from '@/types/common'
import { SystemDevice } from '@/types/device'
import { UserDevice } from '@/types/user'

export const dealerPortalService = {
  getOverview: async (signal?: AbortSignal): Promise<DealerPortalOverviewV2> => {
    const response = await axiosClient.get<DealerPortalOverviewV2>(
      API_ENDPOINTS.DEALER_PORTAL_OVERVIEW,
      { signal }
    )
    return response.data
  },

  getReports: async (
    period: DealerReportPeriod = 'MONTH',
    signal?: AbortSignal
  ): Promise<DealerPortalReportV2> => {
    const response = await axiosClient.get<DealerPortalReportV2>(
      API_ENDPOINTS.DEALER_PORTAL_REPORTS,
      { params: { period }, signal }
    )
    return response.data
  },

  getPlan: async (signal?: AbortSignal): Promise<DealerPlanV2> => {
    const response = await axiosClient.get<DealerPlanV2>(
      API_ENDPOINTS.DEALER_PORTAL_PLAN,
      { signal }
    )
    return response.data
  },

  getWorkers: async (
    params?: DealerWorkerFilterParams,
    signal?: AbortSignal
  ): Promise<DealerPortalWorkersV2> => {
    const response = await axiosClient.get<DealerPortalWorkersV2>(
      API_ENDPOINTS.DEALER_PORTAL_WORKERS,
      { params, signal }
    )
    return response.data
  },

  getWorkshopDevices: async (
    params?: { status?: string; page?: number; size?: number },
    signal?: AbortSignal
  ): Promise<PageResponse<SystemDevice>> => {
    const response = await axiosClient.get<PageResponse<SystemDevice>>(
      API_ENDPOINTS.DEALER_PORTAL_DEVICES,
      { params, signal }
    )
    return response.data
  },

  getLibrary: async (
    params?: { search?: string; page?: number; size?: number },
    signal?: AbortSignal
  ): Promise<DealerPortalLibraryV2> => {
    const response = await axiosClient.get<DealerPortalLibraryV2>(
      API_ENDPOINTS.DEALER_PORTAL_LIBRARY,
      { params, signal }
    )
    return response.data
  },

  getMyBranding: async (signal?: AbortSignal): Promise<DealerBrandingV2> => {
    const response = await axiosClient.get<DealerBrandingV2>(
      API_ENDPOINTS.DEALER_ME_BRANDING,
      { signal }
    )
    return response.data
  },

  updateMyBranding: async (payload: UpdateDealerBrandingRequest): Promise<DealerBrandingV2> => {
    const response = await axiosClient.put<DealerBrandingV2>(
      API_ENDPOINTS.DEALER_ME_BRANDING,
      payload
    )
    return response.data
  },

  resetMyBranding: async (): Promise<DealerBrandingV2> => {
    const response = await axiosClient.delete<DealerBrandingV2>(
      API_ENDPOINTS.DEALER_ME_BRANDING
    )
    return response.data
  },

  uploadBrandingAsset: async (
    slot: DealerBrandingAssetSlot,
    file: File
  ): Promise<DealerBrandingV2> => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axiosClient.post<DealerBrandingV2>(
      API_ENDPOINTS.DEALER_ME_BRANDING_ASSET(slot),
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return response.data
  },

  deleteBrandingAsset: async (slot: DealerBrandingAssetSlot): Promise<DealerBrandingV2> => {
    const response = await axiosClient.delete<DealerBrandingV2>(
      API_ENDPOINTS.DEALER_ME_BRANDING_ASSET(slot)
    )
    return response.data
  },

  fetchBrandingAssetBlobUrl: async (
    slot: DealerBrandingAssetSlot,
    signal?: AbortSignal
  ): Promise<string> => {
    const response = await axiosClient.get<Blob>(
      API_ENDPOINTS.DEALER_ME_BRANDING_ASSET(slot),
      { responseType: 'blob', signal }
    )
    return URL.createObjectURL(response.data)
  },

  getMySessionDetail: async (signal?: AbortSignal): Promise<UserSessionDetailV2> => {
    const response = await axiosClient.get<UserSessionDetailV2>(
      API_ENDPOINTS.SESSIONS_ME,
      { signal }
    )
    return response.data
  },

  revokeMyDevice: async (deviceId: number): Promise<UserDevice> => {
    const response = await axiosClient.delete<UserDevice>(
      API_ENDPOINTS.SESSIONS_ME_DEVICE_REVOKE(deviceId)
    )
    return response.data
  },
}
