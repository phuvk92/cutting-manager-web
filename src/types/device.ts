import type { DeviceStatus, PresenceStatus, SessionStatus } from './auth'

export type DeviceStatusFilter = 'ACTIVE' | 'REVOKED' | 'ALL'

export interface DeviceStats {
  activeNow: number
  registered: number
  usersAtLimit: number
  staleDevices: number
  onlineNow?: number
  activeSessions?: number
  onlineUsers?: number
  revokedDevices?: number
}

export interface SystemDevice {
  deviceRegId: number
  userId: number
  username?: string | null
  fullName?: string | null
  dealerId?: number | null
  dealerName?: string | null
  deviceName?: string | null
  platform?: string | null
  lastIp?: string | null
  firstSeenAt?: string | null
  lastSeenAt?: string | null
  status?: DeviceStatus | null
  revokedAt?: string | null
  revokedBy?: string | null
  deviceStatus?: DeviceStatus | null
  sessionStatus?: SessionStatus | null
  presenceStatus?: PresenceStatus | null
  lastLoginAt?: string | null
  lastLogoutAt?: string | null
  sessionStartedAt?: string | null
  sessionLastAccessAt?: string | null
  clientType?: string | null
  clientVersion?: string | null
  sessionCheckedAt?: string | null
  sessionVerified?: boolean
}

export interface DeviceFilterParams {
  q?: string
  dealerId?: number
  status?: DeviceStatusFilter
  presenceStatus?: PresenceStatus | 'ALL'
  sessionStatus?: SessionStatus | 'ALL'
  page?: number
  size?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}

export interface KeycloakSessionInfo {
  sessionId?: string | null
  userId?: string | null
  username?: string | null
  ipAddress?: string | null
  clientType?: string | null
  clients?: string[]
  startedAt?: string | null
  lastAccessAt?: string | null
  offline?: boolean
}

export interface LoginSessionEvent {
  id: number
  userId?: number | null
  username?: string | null
  role?: string | null
  dealerId?: number | null
  dealerName?: string | null
  clientType?: string | null
  clientVersion?: string | null
  deviceId?: string | null
  deviceRegId?: number | null
  deviceName?: string | null
  sessionId?: string | null
  eventType: string
  result: string
  errorCode?: string | null
  ipAddress?: string | null
  details?: string | null
  createdAt: string
}

export interface SessionSummaryV2 {
  totalUsers: number
  onlineUsers: number
  offlineUsers: number
  authenticatedUsers: number
  loggedOutUsers: number
  expiredUsers: number
  unknownUsers: number
  neverLoggedInUsers: number
  activeDevices: number
  revokedDevices: number
  onlineDevices: number
  offlineDevices: number
  activeSessionsCount: number
  webActiveSessionsCount: number
  cuttingAppActiveSessionsCount: number
  keycloakVerified: boolean
  checkedAt?: string | null
  onlineTimeoutSeconds: number
  heartbeatIntervalSeconds: number
}

export interface UserSessionDetailV2 {
  userId: number
  username: string
  fullName?: string | null
  role: string
  dealerId?: number | null
  dealerName?: string | null
  enabled: boolean
  lastLoginAt?: string | null
  lastLogoutAt?: string | null
  lastSeenAt?: string | null
  sessionStatus: SessionStatus
  presenceStatus: PresenceStatus
  keycloakVerified: boolean
  checkedAt?: string | null
  activeSessionCount: number
  activeSessions: KeycloakSessionInfo[]
  devices: SystemDevice[]
}
