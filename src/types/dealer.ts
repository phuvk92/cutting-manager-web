export interface Dealer {
  id: number
  code: string
  name: string
  region?: string
  address?: string
  phone?: string
  email?: string
  contactPerson?: string
  plan?: string
  dueDate?: string
  status: 'ACTIVE' | 'EXPIRING' | 'LOCKED' | string
  usersCount: number
  notes?: string
  // Thông tin tài khoản AGENT duy nhất của đại lý
  agentUserId?: number | null
  agentUsername?: string | null
  agentFullName?: string | null
  agentEmail?: string | null
  agentPhone?: string | null
  agentEnabled?: boolean | null
  // Thông tin gói account của đại lý
  maxAccounts?: number
  createdAccounts?: number
  remainingAccounts?: number
  totalAllocatedDays?: number
  usedAllocatedDays?: number
  remainingAllocatedDays?: number
  packageStartDate?: string | null
  packageExpiryDate?: string | null
  packageStatus?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | string
  packageExpired?: boolean
  hasLogo?: boolean
  logoUrl?: string | null
  logoVersion?: number
  logoOriginalFilename?: string | null
  logoContentType?: string | null
  logoFileSize?: number | null
  logoWidth?: number | null
  logoHeight?: number | null
  logoUpdatedAt?: string | null
  logoUpdatedBy?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface DealerLogoMetadata {
  dealerId: number
  dealerCode: string
  dealerName: string
  hasLogo: boolean
  logoUrl: string | null
  downloadUrl: string | null
  originalFilename: string | null
  contentType: string | null
  fileSize: number | null
  width: number | null
  height: number | null
  logoVersion: number
  etag: string | null
  logoUpdatedAt: string | null
  logoUpdatedBy: string | null
  maxFileSizeBytes: number
}

export interface DealerLogoEvent {
  id: number
  dealerId: number
  dealerCode?: string | null
  dealerName?: string | null
  actorUserId?: number | null
  actorUsername?: string | null
  actorRole?: string | null
  action: 'DEALER_LOGO_CREATED' | 'DEALER_LOGO_UPDATED' | 'DEALER_LOGO_DELETED' | string
  logoVersion: number
  result: string
  originalFilename?: string | null
  contentType?: string | null
  fileSize?: number | null
  details?: string | null
  createdAt: string
}

export interface CreateDealerRequest {
  code: string
  name: string
  region?: string
  address?: string
  phone?: string
  email?: string
  contactPerson?: string
  status?: string
  notes?: string
  // Thông tin tài khoản AGENT
  agentUsername?: string
  agentEmail?: string
  agentPassword?: string
  agentFullName?: string
  agentPhone?: string
  // Gói account
  maxAccounts?: number
  totalAllocatedDays?: number
  packageStartDate?: string | null
  packageExpiryDate?: string | null
  packageStatus?: string
}

export interface UpdateDealerRequest {
  code: string
  name: string
  region?: string
  address?: string
  phone?: string
  email?: string
  contactPerson?: string
  status?: string
  notes?: string
  // Cập nhật hoặc liên kết tài khoản AGENT
  existingAgentUserId?: number | null
  agentUsername?: string
  agentEmail?: string
  agentPassword?: string
  agentFullName?: string
  agentPhone?: string
  // Gói account
  maxAccounts?: number
  totalAllocatedDays?: number
  packageStartDate?: string | null
  packageExpiryDate?: string | null
  packageStatus?: string
}

export interface DealerPackageResponse {
  dealerId: number
  dealerCode: string
  dealerName: string
  maxAccounts: number
  createdAccounts: number
  remainingAccounts: number
  totalAllocatedDays: number
  usedAllocatedDays: number
  remainingAllocatedDays: number
  packageStartDate?: string | null
  packageExpiryDate?: string | null
  packageStatus: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | string
  packageExpired?: boolean
  packageActive?: boolean
  expired?: boolean
  active?: boolean
}

export interface DealerStats {
  total: number
  active: number
  expiring: number
  locked: number
}
