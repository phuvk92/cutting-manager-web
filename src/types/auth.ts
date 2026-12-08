export type Role = 'ADMIN' | 'AGENT' | 'USER'

export interface UserSummary {
  id: number
  username: string
  email: string
  fullName?: string
  avatar?: string
  role: Role
  dealerId?: number
  dealerName?: string
  dealerCode?: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: UserSummary
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
  confirmPassword?: string
}

export interface MessageResponse {
  message: string
}

export type SessionStatus = 'AUTHENTICATED' | 'LOGGED_OUT' | 'EXPIRED' | 'REVOKED' | 'UNKNOWN'
export type PresenceStatus = 'ONLINE' | 'OFFLINE' | 'UNKNOWN'
export type DeviceStatus = 'ACTIVE' | 'REVOKED'

export interface LogoutRequest {
  refreshToken?: string | null
  clientType?: 'WEB' | 'CUTTING_APP' | string
}

export interface HeartbeatRequest {
  clientType?: 'WEB' | 'CUTTING_APP' | string
  clientVersion?: string
  deviceId?: string
}

export interface HeartbeatResponse {
  status: string
  serverTime: string
  sessionStatus: SessionStatus
  presenceStatus: PresenceStatus
  heartbeatIntervalSeconds: number
  onlineTimeoutSeconds: number
  throttled: boolean
}
