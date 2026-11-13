import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import { SvgFile, SvgFilterParams } from '@/types/svg'
import { PageResponse } from '@/types/common'
import { normalizeSvgFilename } from '@/utils/formatters'

export { normalizeSvgFilename }

export const svgService = {
  getSvgFiles: async (params?: SvgFilterParams): Promise<PageResponse<SvgFile>> => {
    const response = await axiosClient.get<PageResponse<SvgFile>>(API_ENDPOINTS.SVG_LIST, {
      params,
    })
    return response.data
  },

  getPreviewBlobUrl: async (id: number, layout?: string): Promise<string> => {
    const response = await axiosClient.get<Blob>(API_ENDPOINTS.SVG_PREVIEW(id), {
      params: layout ? { layout } : undefined,
      responseType: 'blob',
    })
    const contentType = response.data.type || response.headers?.['content-type'] || 'image/svg+xml'
    const blob = response.data.type
      ? response.data
      : new Blob([response.data], { type: String(contentType) })
    return URL.createObjectURL(blob)
  },

  getThumbnailBlobUrl: async (url: string): Promise<string> => {
    if (!url) throw new Error('Thumbnail URL is required')
    // thumbnailUrl từ backend đã có sẵn tiền tố /api — gỡ đi để không bị baseURL nối lần nữa
    const path = url.startsWith('/api/') ? url.slice(4) : url
    const response = await axiosClient.get<Blob>(path, { responseType: 'blob' })
    return URL.createObjectURL(response.data)
  },

  downloadSvg: async (id: number, filename?: string): Promise<void> => {
    const safeFilename = normalizeSvgFilename(filename, id)
    const response = await axiosClient.get<Blob>(API_ENDPOINTS.SVG_DOWNLOAD(id), {
      responseType: 'blob',
    })

    const contentType = response.data.type || response.headers?.['content-type'] || 'image/svg+xml'
    const blob = response.data.type ? response.data : new Blob([response.data], { type: String(contentType) })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', safeFilename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },
}
