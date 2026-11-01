export type ShareType = 'ALL' | 'ADMIN_TO_CLIENT' | 'CLIENT_TO_CLIENT'
export type ShareStatus = 'ALL' | 'ACTIVE' | 'REVOKED' | 'EXPIRED'

export interface UserSummary {
  id: number
  username: string
  fullName?: string
  role?: string
  dealerId?: number
  dealerName?: string
}

export interface AdminShareItem {
  uid: string
  originalId: number
  shareId: string
  shareType: 'ADMIN_TO_CLIENT' | 'CLIENT_TO_CLIENT'
  fileId: number
  fileName: string
  categoryName?: string
  sharedBy?: UserSummary
  recipient?: UserSummary
  ownerClientId?: string
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED'
  expiresAt?: string
  revokedAt?: string
  revokedBy?: UserSummary
  revokeReason?: string
  verifyCount: number
  failedVerifyCount: number
  previewCount: number
  downloadCount: number
  lastAccessedAt?: string
  createdAt: string
  updatedAt: string
  version: 'V1' | 'V2'
}

export interface AdminShareStats {
  totalShares: number
  adminShares: number
  clientShares: number
  activeShares: number
  revokedShares: number
  expiredShares: number
  totalPreviews: number
  totalDownloads: number
  totalVerifies: number
  activeClients: number
  sharesCreatedToday: number
  sharesCreatedThisMonth: number
}

export interface AdminShareActivity {
  id: number
  timestamp: string
  shareId?: string
  shareType?: string
  fileId?: number
  fileName?: string
  action: string
  actionDisplay: string
  actorUsername?: string
  actorRole?: string
  clientSource?: string
  clientRecipient?: string
  dealerName?: string
  result: 'SUCCESS' | 'FAILED'
  httpStatus?: number
  clientIp?: string
  requestId?: string
  reason?: string
  details?: string
}

export interface AdminShareFilterParams {
  shareType?: string
  status?: string
  keyword?: string
  dealerId?: number
  fileId?: number
  from?: string
  to?: string
  page?: number
  size?: number
  sort?: string
}

export interface AdminShareActivityFilterParams {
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
}
