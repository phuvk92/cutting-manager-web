export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  ME: '/auth/me',
  CHANGE_PASSWORD: '/auth/change-password',
  AUTH_LOGIN: '/auth/login',
  AUTH_ME: '/auth/me',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_LOGOUT: '/auth/logout',

  // Cây danh mục xe 4 cấp BRAND › SERIES › MODEL › SUBTYPE (Data Center v2)
  VEHICLE_NODES: '/vehicle-nodes',
  VEHICLE_NODE_DETAIL: (id: number | string) => `/vehicle-nodes/${id}`,
  VEHICLE_NODE_IMPACT: (id: number | string) => `/vehicle-nodes/${id}/impact`,

  // SVG Files
  SVG_LIST: '/svg',
  SVG_UPLOAD: '/svg/upload',
  SVG_BATCH_UPLOAD: '/svg/batch',
  SVG_DETAIL: (id: number | string) => `/svg/${id}`,
  SVG_PREVIEW: (id: number | string) => `/svg/${id}/preview`,
  SVG_DOWNLOAD: (id: number | string) => `/svg/${id}/download`,
  SVG_DELETE: (id: number | string) => `/svg/${id}`,
  SVG_THUMBNAIL: (id: number | string) => `/svg/${id}/thumbnail`,

  // Data Center v2 — kho part file (SA-DanhMucXe-v2 §3.2); cây xe khai ở trên
  ADMIN_FILES: '/admin/files',
  ADMIN_FILE_STATS: '/admin/files/stats',
  ADMIN_FILE_DETAIL: (id: number | string) => `/admin/files/${id}`,
  FILE_CATEGORIES: '/v1/file-categories',

  // Danh mục kho mẫu & part (PartLibraryCategory) — hoàn toàn độc lập với Danh mục xe
  PART_LIBRARY_CATEGORIES: '/part-library-categories',
  PART_LIBRARY_CATEGORIES_ACTIVE: '/part-library-categories/active',
  PART_LIBRARY_CATEGORY_DETAIL: (id: number | string) => `/part-library-categories/${id}`,

  // Users (ADMIN and AGENT)
  USERS_LIST: '/users',
  USER_STATS: '/users/stats',
  USER_DETAIL: (id: number | string) => `/users/${id}`,
  USER_CREATE: '/users',
  USER_UPDATE: (id: number | string) => `/users/${id}`,
  USER_RESET_PASSWORD: (id: number | string) => `/users/${id}/reset-password`,
  USER_ROLE: (id: number | string) => `/users/${id}/role`,
  USER_STATUS: (id: number | string) => `/users/${id}/status`,
  USER_DELETE: (id: number | string) => `/users/${id}`,
  USER_DEVICES: (id: number | string) => `/users/${id}/devices`,
  USER_DEVICE_REVOKE: (id: number | string, deviceId: number | string) => `/users/${id}/devices/${deviceId}`,

  // Devices toàn hệ thống (ADMIN + AGENT)
  DEVICES: '/devices',
  DEVICE_STATS: '/devices/stats',

  // Session & Presence Monitoring V2 (Keycloak + Heartbeat)
  SESSIONS_HEARTBEAT: '/v2/sessions/heartbeat',
  SESSIONS_SUMMARY: '/v2/sessions/summary',
  SESSIONS_LOGIN_HISTORY: '/v2/sessions/login-history',
  SESSIONS_LOGIN_HISTORY_EXPORT: '/v2/sessions/login-history/export',
  SESSIONS_USER_DETAIL: (userId: number | string) => `/v2/sessions/users/${userId}`,
  SESSIONS_ME: '/v2/sessions/me',
  SESSIONS_ME_DEVICE_REVOKE: (deviceId: number | string) => `/v2/sessions/me/devices/${deviceId}`,

  // Dealer Portal V2 (AGENT tenant-isolated)
  DEALER_PORTAL_OVERVIEW: '/v2/dealer-portal/overview',
  DEALER_PORTAL_REPORTS: '/v2/dealer-portal/reports',
  DEALER_PORTAL_PLAN: '/v2/dealer-portal/plan',
  DEALER_PORTAL_WORKERS: '/v2/dealer-portal/workers',
  DEALER_PORTAL_DEVICES: '/v2/dealer-portal/devices',
  DEALER_PORTAL_LIBRARY: '/v2/dealer-portal/library',

  // Dealer Branding V2 (AGENT self-service)
  DEALER_ME_BRANDING: '/v2/dealers/me/branding',
  DEALER_ME_BRANDING_ASSET: (slot: 'login-bg' | 'watermark' | 'app-icon') =>
    `/v2/dealers/me/branding/assets/${slot}`,


  // Cut Quota & Credit Ledger (ADMIN only — non-V1)
  ADMIN_CUT_QUOTA_DEALER: (dealerId: number | string) => `/admin/cut-quota/dealers/${dealerId}`,
  ADMIN_CUT_QUOTA_LEDGER: '/admin/cut-quota/ledger',
  ADMIN_CUT_QUOTA_STATS: '/admin/cut-quota/stats',
  ADMIN_CUT_QUOTA_RECONCILE: (dealerId: number | string) => `/admin/cut-quota/reconciliation/${dealerId}`,

  // Actuator
  HEALTH: '/actuator/health',
  INFO: '/actuator/info',

  // Audit Logs (ADMIN only)
  AUDIT_LOGS_LIST: '/audit-logs',
  AUDIT_LOG_DETAIL: (id: number | string) => `/audit-logs/${id}`,

  // Audit Logs V2 (Internal API Calls - ADMIN only)
  AUDIT_V2_LIST: '/admin/audit/v2',
  AUDIT_V2_DETAIL: (id: number | string) => `/admin/audit/v2/${id}`,
  AUDIT_V2_STATS: '/admin/audit/v2/stats',
  AUDIT_V2_EXPORT: '/admin/audit/v2/export',

  // Bản đã lưu của User (V2 - AES-256-GCM encrypted storage)
  ADMIN_USER_FILES: '/admin/v2/user-files',
  AGENT_USER_FILES: '/agent/v2/user-files',
  INTERNAL_USER_FILES: '/internal/v2/user-files',
  ADMIN_USER_FILE_DETAIL: (id: number | string) => `/admin/v2/user-files/${id}`,
  ADMIN_USER_FILE_DOWNLOAD: (id: number | string) => `/admin/v2/user-files/${id}/download`,
  ADMIN_USER_FILE_PREVIEW: (id: number | string) => `/admin/v2/user-files/${id}/preview`,
  ADMIN_USER_FILE_SHARES: (id: number | string) => `/admin/v2/user-files/${id}/shares`,
  ADMIN_USER_FILE_REVOKE_SHARE: (id: number | string, userId: number | string) =>
    `/admin/v2/user-files/${id}/shares/${userId}`,
  AGENT_USER_FILE_DETAIL: (id: number | string) => `/agent/v2/user-files/${id}`,
  INTERNAL_USER_FILE_DETAIL: (id: number | string) => `/internal/v2/user-files/${id}`,
  INTERNAL_USER_FILE_DOWNLOAD: (id: number | string) => `/internal/v2/user-files/${id}/download`,
  INTERNAL_USER_FILE_PREVIEW: (id: number | string) => `/internal/v2/user-files/${id}/preview`,
  INTERNAL_USER_FILE_SHARES: (id: number | string) => `/internal/v2/user-files/${id}/shares`,
  INTERNAL_USER_FILE_REVOKE_SHARE: (id: number | string, userId: number | string) =>
    `/internal/v2/user-files/${id}/shares/${userId}`,

  // Client-to-Client SVG Shares (Internal API V2)
  CLIENT_SHARES: '/internal/v2/shares',
  CLIENT_SHARE_DETAIL: (shareId: string) => `/internal/v2/shares/${shareId}`,
  CLIENT_SHARE_REVOKE: (shareId: string) => `/internal/v2/shares/${shareId}`,
  CLIENT_SHARE_VERIFY: (shareId: string) => `/internal/v2/shares/${shareId}/verify`,
  CLIENT_SHARE_PREVIEW: (shareId: string) => `/internal/v2/shares/${shareId}/preview`,
  CLIENT_SHARE_DOWNLOAD: (shareId: string) => `/internal/v2/shares/${shareId}/download`,

  // Admin Centralized Shares Management
  ADMIN_SHARES: '/admin/shares',
  ADMIN_SHARE_DETAIL: (shareId: string) => `/admin/shares/${shareId}`,
  ADMIN_SHARE_HISTORY: (shareId: string) => `/admin/shares/${shareId}/history`,
  ADMIN_SHARE_ACTIVITY_HISTORY: '/admin/shares/activity-history',
  ADMIN_SHARE_STATISTICS: '/admin/shares/statistics',
  ADMIN_SHARE_REVOKE: (shareId: string) => `/admin/shares/${shareId}/revoke`,

  // Dealers (ADMIN only)
  DEALERS_LIST: '/dealers',
  DEALERS_ALL: '/dealers/all',
  DEALER_STATS: '/dealers/stats',
  DEALER_GENERATE_CODE: '/dealers/generate-code',
  DEALER_DETAIL: (id: number | string) => `/dealers/${id}`,
  DEALER_CREATE: '/dealers',
  DEALER_UPDATE: (id: number | string) => `/dealers/${id}`,
  DEALER_STATUS: (id: number | string) => `/dealers/${id}/status`,
  DEALER_DELETE: (id: number | string) => `/dealers/${id}`,
  DEALER_MY_PACKAGE: '/dealers/my-package',
  DEALER_PACKAGE: (id: number | string) => `/dealers/${id}/package`,
  DEALER_USERS: (id: number | string) => `/dealers/${id}/users`,

  // Dealer Logo V2 (AGENT self-service & ADMIN management)
  DEALER_ME_LOGO: '/v2/dealers/me/logo',
  DEALER_ME_LOGO_FILE: '/v2/dealers/me/logo/file',
  DEALER_ME_LOGO_HISTORY: '/v2/dealers/me/logo/history',
  DEALER_ADMIN_LOGO: (dealerId: number | string) => `/v2/dealers/${dealerId}/logo`,
  DEALER_ADMIN_LOGO_FILE: (dealerId: number | string) => `/v2/dealers/${dealerId}/logo/file`,
  DEALER_ADMIN_LOGO_HISTORY: (dealerId: number | string) => `/v2/dealers/${dealerId}/logo/history`,
  DEALER_LOGO_HISTORY: '/v2/dealers/logo-history',

  // Lịch sử cắt V2 (ADMIN global & AGENT tenant-isolated)
  V2_CUT_HISTORY: '/v2/cut-history',
  V2_CUT_HISTORY_STATS: '/v2/cut-history/stats',
  V2_CUT_HISTORY_DETAIL: (id: number | string) => `/v2/cut-history/${id}`,
  V2_CUT_HISTORY_EXPORT: '/v2/cut-history/export',
} as const
