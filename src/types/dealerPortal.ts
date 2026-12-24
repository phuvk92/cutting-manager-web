import { DealerPackageResponse } from './dealer'
import { DealerCutQuotaRecord } from './activityHistory'
import { PageResponse } from './common'
import { User } from './user'

export interface DealerPortalOverviewV2 {
  dealer: {
    id: number
    code: string
    name: string
    plan: string
    status: string
    packageStatus: string
    packageExpiryDate: string | null
    daysRemaining: number | null
    packageExpired: boolean
    hasLogo: boolean
    logoVersion: number
  }
  license: {
    usedAccounts: number
    maxAccounts: number
    remainingAccounts: number
    totalAllocatedDays: number
    usedAllocatedDays: number
    remainingAllocatedDays: number
    activatedDevices: number
    maxTotalDevices: number
  }
  kpis: {
    yesterdayJobs: number
    todayJobs: number
    totalJobs14Days: number
    errorJobs14Days: number
    errorRatePercent: number | null
    activeWorkers: number
    totalWorkers: number
    onlineWorkers: number
    presenceVerified: boolean
    monthFilmMeters?: number | null
    avgFilmMetersPerJob?: number | null
  }
  dailyOutput: Array<{
    date: string
    dayLabel: string
    totalJobs: number
    completedJobs: number
    errorJobs: number
  }>
  maxDailyJobs: number
  chartRangeLabel: string
  alerts: Array<{
    key: string
    severity: 'danger' | 'warn' | 'info' | string
    title: string
    meta: string
    actionRoute: string
  }>
  workerStatsPeriodLabel: string
  workerStats: Array<{
    userId: number | null
    username: string
    fullName: string
    totalJobs: number
    errorJobs: number
    errorRatePercent: number | null
    lastCutAt: string | null
    totalFilmMeters?: number | null
  }>
  generatedAt: string
}

export type DealerReportPeriod = 'WEEK' | 'MONTH' | 'QUARTER'

export interface DealerPortalReportV2 {
  period: DealerReportPeriod | string
  periodLabel: string
  fromDate: string
  toDate: string
  totalJobs: number
  completedJobs: number
  recutJobs: number
  misalignedJobs: number
  errorJobs: number
  errorRatePercent: number | null
  uniqueVehicles: number
  uniqueWorkers: number
  totalCutsConsumed: number
  totalFilmMeters: number | null
  wastedFilmMeters?: number | null
  topModels: Array<{
    vehicleLabel: string
    jobCount: number
    sharePercent: number
  }>
  errorCauses?: Array<{
    code: string
    label: string
    count: number
    sharePercent: number
    color: string
  }>
  workerBreakdown: Array<{
    userId: number | null
    username: string
    fullName: string
    totalJobs: number
    errorJobs: number
    errorRatePercent: number | null
    lastCutAt: string | null
    totalFilmMeters?: number | null
  }>
  generatedAt: string
}

export interface DealerPlanV2 {
  dealerId: number
  dealerCode: string
  dealerName: string
  plan: string
  dueDate: string | null
  dealerStatus: string
  accountPackage: DealerPackageResponse
  activatedDevices: number
  maxTotalDevices: number
  daysRemaining: number | null
  cutQuota: DealerCutQuotaRecord | null
  recentHistory: Array<{
    id: number
    action: string
    changeDays: number | null
    newMaxAccounts: number | null
    newTotalDays: number | null
    notes: string | null
    createdBy: string | null
    createdAt: string
  }>
}

export type DealerBrandingAssetSlot = 'login-bg' | 'watermark' | 'app-icon'
export type BrandingThemeMode = 'light' | 'dark' | 'system'

export interface DealerBrandingV2 {
  dealerId: number
  dealerCode: string
  dealerName: string
  customized: boolean
  displayName: string | null
  slogan: string | null
  hotline: string | null
  primaryColor: string
  secondaryColor: string | null
  theme: BrandingThemeMode
  allowWorkerThemeToggle: boolean
  showDealerNameNextToLogo: boolean
  protectScreenCapture: boolean
  receiptFooter: string | null
  printLogoOnReceipt: boolean
  watermarkPdf: boolean
  hasLogo: boolean
  logoVersion: number
  logoFilename: string | null
  hasLoginBg: boolean
  loginBgFilename: string | null
  hasWatermark: boolean
  watermarkFilename: string | null
  hasAppIcon: boolean
  appIconFilename: string | null
  updatedAt: string | null
}

export interface UpdateDealerBrandingRequest {
  displayName?: string | null
  slogan?: string | null
  hotline?: string | null
  primaryColor?: string
  secondaryColor?: string | null
  theme?: BrandingThemeMode
  allowWorkerThemeToggle?: boolean
  showDealerNameNextToLogo?: boolean
  protectScreenCapture?: boolean
  receiptFooter?: string | null
  printLogoOnReceipt?: boolean
  watermarkPdf?: boolean
}

export type DealerWorkerStatusFilter = 'ALL' | 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'LOCKED'

export interface DealerWorkerSummaryV2 {
  totalWorkers: number
  activeWorkers: number
  expiredWorkers: number
  expiringSoonWorkers: number
  lockedWorkers: number
  usedSeats: number
  maxSeats: number
  remainingSeats: number
}

export interface DealerPortalWorkersV2 {
  summary: DealerWorkerSummaryV2
  workers: PageResponse<User>
  monthlyJobsByUserId?: Record<string, number>
  checkedAt: string
}

export interface DealerLibraryItemV2 {
  id: number
  fileName: string
  brandName: string | null
  modelName: string | null
  categoryName: string | null
  fileSize: number | null
  uploadedByUsername: string | null
  uploadedByFullName: string | null
  createdAt: string
  updatedAt: string | null
  status: string
}

export interface DealerPortalLibraryV2 {
  systemTemplateCount: number
  dealerTemplateCount: number
  usedStorageBytes: number
  items: PageResponse<DealerLibraryItemV2>
  generatedAt: string
}

export interface DealerWorkerFilterParams {
  search?: string
  status?: DealerWorkerStatusFilter
  page?: number
  size?: number
  sortBy?: string
  sortDirection?: 'ASC' | 'DESC'
}
