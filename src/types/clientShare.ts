export interface ClientShareItem {
  shareId: string
  fileId: number
  fileName: string
  originalFileName?: string
  fileSize?: number
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED'
  note?: string
  expiresAt?: string
  verifyCount: number
  previewCount: number
  downloadCount: number
  lastAccessedAt?: string
  createdAt: string
  revokedAt?: string
  revokedByUsername?: string
  revokeReason?: string
  createdBy?: {
    id: number
    username: string
    fullName?: string
  }
}

export interface CreateClientShareRequest {
  fileId: number
  password: string
  expiresAt?: string
  note?: string
}

export interface RevokeClientShareRequest {
  reason?: string
}

export interface VerifyClientShareRequest {
  password: string
}

export interface VerifyClientShareResponse {
  shareToken: string
  tokenType: string
  expiresIn: number
  shareId: string
  fileId: number
  fileName: string
}

export interface ClientShareListParams {
  page?: number
  size?: number
  status?: string
  fileId?: number
  keyword?: string
  from?: string
  to?: string
}

export interface ClientShareListResponse {
  content: ClientShareItem[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}
