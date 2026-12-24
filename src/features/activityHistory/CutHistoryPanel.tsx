import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Button, DatePicker, Empty, Input, Pagination, Segmented, Select, Skeleton, Tooltip, message } from 'antd'
import { ReloadOutlined, DownloadOutlined, InfoCircleOutlined, ScissorOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import {
  ActivityDrawerItem,
  ActivityScope,
  CutHistoryStatsV2,
  CutJobV2Record,
  DatePresetKey,
} from '@/types/activityHistory'
import { Dealer } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import { formatVietnamDateTime, getDateRangeForPreset, parseInVietnamTz } from '@/utils/activityTime'
import { extractErrorMessage } from '@/utils/error'
import { ActivityDetailDrawer } from './ActivityDetailDrawer'
import { CreditTransactionTable } from './CreditTransactionTable'

const { RangePicker } = DatePicker

interface CutHistoryPanelProps {
  scope: ActivityScope
  initialDealerId?: number
  initialUserId?: number
  initialUsername?: string
  hideDealerFilter?: boolean
  hideFilters?: boolean
  hideHeader?: boolean
  hideQuotaLedgerSubTab?: boolean
  dealerPortalCompact?: boolean
  onSelectUsername?: (username: string, userId?: number | null) => void
  onSelectDealer?: (dealerId: number) => void
}

const VI_WEEKDAYS = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
]

function getOutcomeBadgeStyle(outcome?: string | null): { label: string; bg: string; color: string } {
  const norm = (outcome || '').toUpperCase()
  if (norm === 'RECUT') {
    return { label: 'Cắt lại', bg: '#FBF0DF', color: '#8A5A12' }
  }
  if (norm === 'MISALIGNED') {
    return { label: 'Lệch dao', bg: '#FAE7E3', color: '#A93823' }
  }
  return { label: 'Hoàn tất', bg: '#E6F1EB', color: '#2E7D5B' }
}

function formatDayHeading(dayKey: string): string {
  const parsed = dayjs(dayKey, 'YYYY-MM-DD')
  if (!parsed.isValid()) return dayKey
  const weekday = VI_WEEKDAYS[parsed.day()] || ''
  return `${weekday}, ${parsed.format('DD/MM/YYYY')}`
}

function formatFilmNumber(meters: number): string {
  const rounded = Math.round(meters * 100) / 100
  return `${String(rounded).replace('.', ',')} m`
}

interface DayGroup {
  dayKey: string
  dateLabel: string
  summary: string
  errorLabel: string
  errorColor: string
  rows: CutJobV2Record[]
}

export const CutHistoryPanel: React.FC<CutHistoryPanelProps> = ({
  scope,
  initialDealerId,
  initialUserId,
  initialUsername,
  hideDealerFilter = false,
  hideFilters = false,
  hideHeader = false,
  hideQuotaLedgerSubTab = false,
  dealerPortalCompact = false,
  onSelectUsername,
  onSelectDealer,
}) => {
  const { t } = useTranslation('activityHistory')
  const isAdmin = scope.role === 'ADMIN'

  const [viewMode, setViewMode] = useState<'jobs' | 'ledger'>('jobs')
  const [datePreset, setDatePreset] = useState<DatePresetKey>('all')
  const [from, setFrom] = useState<string | undefined>(undefined)
  const [to, setTo] = useState<string | undefined>(undefined)
  const [dealerId, setDealerId] = useState<number | undefined>(
    isAdmin ? initialDealerId : undefined
  )
  const [username, setUsername] = useState<string | undefined>(initialUsername)
  const [outcome, setOutcome] = useState<string>('ALL')
  const [keywordInput, setKeywordInput] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')

  const [dealers, setDealers] = useState<Dealer[]>([])
  const [records, setRecords] = useState<CutJobV2Record[]>([])
  const [stats, setStats] = useState<CutHistoryStatsV2 | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(50)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drawerItem, setDrawerItem] = useState<ActivityDrawerItem | null>(null)

  useEffect(() => {
    if (isAdmin && initialDealerId !== undefined) {
      setDealerId(initialDealerId)
      setPage(0)
    }
  }, [isAdmin, initialDealerId])

  useEffect(() => {
    if (initialUsername !== undefined) {
      setUsername(initialUsername)
      setPage(0)
    }
  }, [initialUsername])

  useEffect(() => {
    if (!isAdmin || hideDealerFilter || hideFilters) return
    const controller = new AbortController()
    activityHistoryService
      .getDealersForFilter(scope, controller.signal)
      .then(list => setDealers(list || []))
      .catch(() => {})
    return () => controller.abort()
  }, [isAdmin, hideDealerFilter, hideFilters, scope])

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      if (viewMode !== 'jobs') return
      setLoading(true)
      setError(null)
      try {
        const filterParams = {
          dealerId: isAdmin ? dealerId : undefined,
          userId: initialUserId,
          username,
          outcome: outcome !== 'ALL' ? outcome : undefined,
          q: keyword || undefined,
          from,
          to,
        }
        const [pageRes, statsRes] = await Promise.all([
          activityHistoryService.getCutHistoryV2(
            scope,
            { ...filterParams, page, size, sortBy: 'cutAt', sortDirection: 'DESC' },
            signal
          ),
          activityHistoryService
            .getCutHistoryStatsV2(scope, filterParams, signal)
            .catch(() => null),
        ])
        setRecords(pageRes.content || [])
        setTotal(pageRes.totalElements || 0)
        setStats(statsRes)
      } catch (err) {
        if (!axios.isCancel(err)) {
          setError(extractErrorMessage(err))
          setRecords([])
        }
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [scope, viewMode, isAdmin, dealerId, initialUserId, username, outcome, keyword, from, to, page, size]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData])

  const handlePresetChange = (next: DatePresetKey) => {
    setDatePreset(next)
    setPage(0)
    if (next === 'custom') return
    const range = getDateRangeForPreset(next)
    setFrom(range.from)
    setTo(range.to)
  }

  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    setPage(0)
    if (!dates || !dates[0] || !dates[1]) {
      setDatePreset('all')
      setFrom(undefined)
      setTo(undefined)
      return
    }
    setDatePreset('custom')
    setFrom(dates[0].startOf('day').format('YYYY-MM-DDTHH:mm:ss'))
    setTo(dates[1].endOf('day').format('YYYY-MM-DDTHH:mm:ss'))
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await activityExportService.exportCutHistoryV2ServerCsv(scope, {
        dealerId: isAdmin ? dealerId : undefined,
        userId: initialUserId,
        username,
        outcome: outcome !== 'ALL' ? outcome : undefined,
        q: keyword || undefined,
        from,
        to,
      })
      message.success('Đã xuất file Excel/CSV lịch sử cắt thành công')
    } catch (err) {
      message.error(extractErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const dayGroups: DayGroup[] = useMemo(() => {
    const groups = new Map<string, CutJobV2Record[]>()
    for (const row of records) {
      const parsed = parseInVietnamTz(row.cutAt)
      const key = parsed ? parsed.format('YYYY-MM-DD') : 'unknown'
      const list = groups.get(key)
      if (list) {
        list.push(row)
      } else {
        groups.set(key, [row])
      }
    }

    const out: DayGroup[] = []
    groups.forEach((rows, dayKey) => {
      let filmSum = 0
      let hasMeters = false
      let recutCount = 0
      let misalignedCount = 0

      for (const r of rows) {
        if (r.filmUsageMeters !== null && r.filmUsageMeters !== undefined) {
          hasMeters = true
          filmSum += Number(r.filmUsageMeters)
        }
        const o = (r.outcome || '').toUpperCase()
        if (o === 'RECUT') recutCount += 1
        if (o === 'MISALIGNED') misalignedCount += 1
      }

      const errorTotal = recutCount + misalignedCount
      const summaryParts = [`${rows.length} job`]
      if (hasMeters) {
        summaryParts.push(`${formatFilmNumber(filmSum)} phim`)
      }

      out.push({
        dayKey,
        dateLabel: dayKey === 'unknown' ? 'Không rõ ngày' : formatDayHeading(dayKey),
        summary: summaryParts.join(' · '),
        errorLabel: errorTotal > 0 ? `${errorTotal} job lỗi` : 'Không có lỗi',
        errorColor: misalignedCount > 0 ? '#C2452D' : recutCount > 0 ? '#B4741E' : '#2E7D5B',
        rows,
      })
    })
    return out
  }, [records])

  const workerOptions = useMemo(() => {
    const map = new Map<string, string>()
    if (stats?.workerOptions && stats.workerOptions.length > 0) {
      stats.workerOptions.forEach(opt => {
        if (opt.username) {
          map.set(opt.username, opt.fullName?.trim() || opt.username)
        }
      })
    } else {
      ;(stats?.workers || []).forEach(u => map.set(u, u))
    }
    records.forEach(r => {
      if (r.username && !map.has(r.username)) {
        map.set(r.username, r.userFullName?.trim() || r.username)
      }
    })
    if (username && !map.has(username)) {
      map.set(username, username)
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [stats?.workerOptions, stats?.workers, records, username])

  const rangeValue: [Dayjs, Dayjs] | null = from && to ? [dayjs(from), dayjs(to)] : null

  if (viewMode === 'ledger' && isAdmin) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 600, color: '#1E1D1A' }}>
              Sổ cái biến động quỹ lượt cắt
            </div>
            <div style={{ fontSize: 12.5, color: '#6E6D68' }}>
              Theo dõi biến động cấp phát (ALLOCATE), tiêu thụ (CONSUME), hoàn trả (REFUND) và điều chỉnh (ADJUST)
            </div>
          </div>
          <Segmented
            value={viewMode}
            onChange={v => setViewMode(v as 'jobs' | 'ledger')}
            options={[
              { label: 'Lịch sử cắt (theo job)', value: 'jobs' },
              { label: 'Biến động quỹ lượt cắt (Admin)', value: 'ledger' },
            ]}
          />
        </div>
        <CreditTransactionTable
          scope={scope}
          initialDealerId={initialDealerId}
          initialUserId={initialUserId}
          initialUsername={initialUsername}
          hideDealerFilter={hideDealerFilter}
          hideFilters={hideFilters}
          onSelectUsername={onSelectUsername}
          onSelectDealer={onSelectDealer}
        />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header theo thiết kế Dealer Portal.dc.html */}
      {!hideHeader && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 600,
                color: '#1E1D1A',
                fontFamily: "'IBM Plex Sans', sans-serif",
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <ScissorOutlined style={{ color: '#7C3AED' }} />
              <span>Lịch sử cắt</span>
            </div>
            <div style={{ fontSize: 12.5, color: '#6E6D68', marginTop: 2 }}>
              Nhật ký job do app thợ đẩy về, gom theo ngày
            </div>
          </div>
          {isAdmin && !hideQuotaLedgerSubTab && (
            <Segmented
              value={viewMode}
              onChange={v => setViewMode(v as 'jobs' | 'ledger')}
              options={[
                { label: 'Lịch sử cắt (theo job)', value: 'jobs' },
                { label: 'Biến động quỹ lượt cắt (Admin)', value: 'ledger' },
              ]}
            />
          )}
        </div>
      )}

      {/* Thanh công cụ & bộ lọc bám sát Dealer Portal.dc.html */}
      {!hideFilters && dealerPortalCompact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              height: 30,
              padding: '0 10px',
              background: '#FFFFFF',
              border: '1px solid #D8D7D2',
              borderRadius: 5,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8A8983" strokeWidth="1.7" strokeLinecap="round" style={{ flex: 'none' }}>
              <rect x="4" y="5.5" width="16" height="14" rx="2" />
              <path d="M4 10h16" />
              <path d="M8.5 3.5v4" />
              <path d="M15.5 3.5v4" />
            </svg>
            <RangePicker
              variant="borderless"
              size="small"
              suffixIcon={null}
              value={rangeValue}
              onChange={handleRangeChange}
              format="DD/MM/YYYY"
              placeholder={['Từ ngày', 'Đến ngày']}
              style={{
                width: 192,
                padding: 0,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 11.5,
                color: '#35342F',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              height: 30,
              padding: '0 10px',
              background: '#FFFFFF',
              border: '1px solid #D8D7D2',
              borderRadius: 5,
            }}
          >
            <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
              Thợ
            </span>
            <Select
              variant="borderless"
              size="small"
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Tất cả"
              suffixIcon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 9.5 12 15.5 18 9.5" />
                </svg>
              }
              style={{ minWidth: 96 }}
              value={username}
              onChange={val => {
                setUsername(val || undefined)
                setPage(0)
              }}
              options={workerOptions}
            />
          </div>

          <button
            type="button"
            className="pcut-dp-btn-secondary"
            onClick={handleExport}
            disabled={exporting}
            style={{ marginLeft: 'auto', height: 30, padding: '0 13px' }}
          >
            {exporting ? 'Đang xuất...' : 'Xuất Excel'}
          </button>
        </div>
      )}

      {!hideFilters && !dealerPortalCompact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <Select
            style={{ width: 145 }}
            value={datePreset}
            onChange={v => handlePresetChange(v as DatePresetKey)}
            options={[
              { value: 'all', label: t('filters.presets.all') },
              { value: 'today', label: t('filters.presets.today') },
              { value: 'yesterday', label: t('filters.presets.yesterday') },
              { value: 'last7days', label: t('filters.presets.last7days') },
              { value: 'last30days', label: t('filters.presets.last30days') },
              { value: 'thisMonth', label: t('filters.presets.thisMonth') },
              { value: 'lastMonth', label: t('filters.presets.lastMonth') },
              { value: 'custom', label: t('filters.presets.custom') },
            ]}
          />

          <RangePicker
            value={rangeValue}
            onChange={handleRangeChange}
            format="DD/MM/YYYY"
            placeholder={['Từ ngày', 'Đến ngày']}
            style={{ width: 210, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, borderRadius: 5 }}
          />

          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Thợ: Tất cả"
            style={{ width: 145 }}
            value={username}
            onChange={val => {
              setUsername(val || undefined)
              setPage(0)
            }}
            options={workerOptions}
          />

          {isAdmin && !hideDealerFilter && (
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Đại lý: Tất cả"
              style={{ width: 165 }}
              value={dealerId}
              onChange={val => {
                setDealerId(val)
                setPage(0)
              }}
              options={dealers.map(d => ({
                value: d.id,
                label: `${d.name}${d.code ? ` (${d.code})` : ''}`,
              }))}
            />
          )}

          <Select
            style={{ width: 138 }}
            value={outcome}
            onChange={val => {
              setOutcome(val)
              setPage(0)
            }}
            options={[
              { value: 'ALL', label: 'Kết quả: Tất cả' },
              { value: 'COMPLETED', label: 'Hoàn tất' },
              { value: 'RECUT', label: 'Cắt lại' },
              { value: 'MISALIGNED', label: 'Lệch dao' },
              { value: 'ERRORS', label: 'Chỉ các job lỗi' },
            ]}
          />

          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#8A8983' }} />}
            placeholder="Tìm mẫu xe, chi tiết, thợ..."
            style={{ width: 185, borderRadius: 5 }}
            value={keywordInput}
            onChange={e => {
              const v = e.target.value
              setKeywordInput(v)
              if (!v) {
                setKeyword('')
                setPage(0)
              }
            }}
            onPressEnter={() => {
              setKeyword(keywordInput.trim())
              setPage(0)
            }}
          />

          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => {
              setKeyword(keywordInput.trim())
              loadData()
            }}
            style={{
              borderColor: '#D8D7D2',
              borderRadius: 5,
              color: '#35342F',
              fontSize: 11.5,
            }}
          >
            {t('filters.refresh')}
          </Button>

          <Button
            icon={<DownloadOutlined />}
            loading={exporting}
            onClick={handleExport}
            style={{
              marginLeft: 'auto',
              padding: '5px 13px',
              borderColor: '#D8D7D2',
              borderRadius: 5,
              background: '#FFFFFF',
              color: '#35342F',
              fontWeight: 500,
              fontSize: 11.5,
            }}
          >
            Xuất Excel
          </Button>
        </div>
      )}

      {/* Summary metrics strip — chỉ hiện ở Admin, Dealer Portal bám sát Design HTML */}
      {!dealerPortalCompact && stats && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 10,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E4E3DE',
              borderRadius: 6,
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: 11.5, color: '#6E6D68' }}>Tổng lệnh cắt</div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: '#1E1D1A',
                fontFamily: "'IBM Plex Mono', monospace",
                marginTop: 2,
              }}
            >
              {stats.totalJobs.toLocaleString('vi-VN')}
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E4E3DE',
              borderRadius: 6,
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: 11.5, color: '#6E6D68' }}>Tổng phim tiêu thụ</div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: stats.filmUsedDisplay ? '#1E1D1A' : '#6E6D68',
                fontFamily: stats.filmUsedDisplay ? "'IBM Plex Mono', monospace" : "'IBM Plex Sans', sans-serif",
                marginTop: 2,
              }}
            >
              {stats.filmUsedDisplay || 'Chưa có dữ liệu'}
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E4E3DE',
              borderRadius: 6,
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: 11.5, color: '#6E6D68' }}>Job cắt lại / lỗi</div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: stats.errorJobs > 0 ? '#B4741E' : '#2E7D5B',
                fontFamily: "'IBM Plex Mono', monospace",
                marginTop: 2,
              }}
            >
              {stats.errorJobs.toLocaleString('vi-VN')}
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #E4E3DE',
              borderRadius: 6,
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: 11.5, color: '#6E6D68' }}>Số mẫu xe đã cắt</div>
            <div
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: '#1E1D1A',
                fontFamily: "'IBM Plex Mono', monospace",
                marginTop: 2,
              }}
            >
              {stats.uniqueVehicles.toLocaleString('vi-VN')}
            </div>
          </div>
        </div>
      )}

      {/* Info Banner theo thiết kế Dealer Portal.dc.html */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          alignItems: 'flex-start',
          padding: '11px 14px',
          background: '#F1F0EC',
          border: '1px solid #E4E3DE',
          borderRadius: 6,
        }}
      >
        <InfoCircleOutlined style={{ color: '#8A8983', fontSize: 15, marginTop: 2, flex: 'none' }} />
        <div
          style={{
            fontSize: 11.5,
            lineHeight: 1.55,
            fontFamily: "'IBM Plex Sans', sans-serif",
            color: '#4A4945',
          }}
        >
          Dữ liệu được đồng bộ trực tiếp từ các lệnh cắt do app thợ gửi lên, gom theo ngày (múi giờ UTC+7).{' '}
          {isAdmin
            ? 'Admin xem toàn hệ thống và có thể chuyển sang chế độ Biến động quỹ lượt cắt.'
            : 'Dữ liệu được cách ly nghiêm ngặt trong phạm vi đại lý của bạn.'}
        </div>
      </div>

      {/* Error State — không fallback sang mock data */}
      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => loadData()}>
              {t('retry')}
            </Button>
          }
        />
      )}

      {/* Loading / Empty / Day-Grouped Cards */}
      {loading && records.length === 0 ? (
        <div
          style={{
            background: '#FBFBFA',
            border: '1px solid #E4E3DE',
            borderRadius: 6,
            padding: 20,
          }}
        >
          <Skeleton active paragraph={{ rows: 5 }} />
        </div>
      ) : dayGroups.length === 0 ? (
        <div
          style={{
            background: '#FBFBFA',
            border: '1px solid #E4E3DE',
            borderRadius: 6,
            padding: '42px 16px',
            textAlign: 'center',
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span style={{ color: '#6E6D68' }}>
                Chưa có lịch sử cắt trong phạm vi và bộ lọc hiện tại
              </span>
            }
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {dayGroups.map(group => (
            <div
              key={group.dayKey}
              style={{
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
                overflow: 'hidden',
              }}
            >
              {/* Day Group Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 16px',
                  borderBottom: '1px solid #E4E3DE',
                  background: '#FBFBFA',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    font: "600 12.5px 'IBM Plex Sans', sans-serif",
                    color: '#1E1D1A',
                  }}
                >
                  {group.dateLabel}
                </span>
                <span
                  style={{
                    font: "400 11.5px 'IBM Plex Mono', monospace",
                    color: '#6E6D68',
                  }}
                >
                  {group.summary}
                </span>
                <span
                  style={{
                    marginLeft: 'auto',
                    font: "400 11.5px 'IBM Plex Sans', sans-serif",
                    color: group.errorColor,
                  }}
                >
                  {group.errorLabel}
                </span>
              </div>

              {/* Scrollable Table Grid matching Dealer Portal.dc.html */}
              <div style={{ overflowX: 'auto' }}>
                <div style={{ minWidth: 740 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '90px 1fr 160px 110px 110px 120px',
                      padding: '8px 16px',
                      background: '#F1F0EC',
                      borderBottom: '1px solid #E4E3DE',
                      font: "600 10.5px 'IBM Plex Sans', sans-serif",
                      letterSpacing: '0.04em',
                      color: '#6E6D68',
                      textTransform: dealerPortalCompact ? 'none' : 'uppercase',
                    }}
                  >
                    <span>Giờ</span>
                    <span>Mẫu xe / chi tiết</span>
                    <span>Thợ</span>
                    <span style={{ textAlign: 'right' }}>Phim</span>
                    <span style={{ textAlign: 'right' }}>Thời lượng</span>
                    <span style={{ textAlign: 'right' }}>Kết quả</span>
                  </div>

                  {group.rows.map((r, idx) => {
                    const badge = getOutcomeBadgeStyle(r.outcome)
                    const timeStr = formatVietnamDateTime(r.cutAt, 'HH:mm')
                    const titleParts = [r.vehicleLabel, r.partLabel].filter(Boolean)
                    const modelText = titleParts.length > 0 ? titleParts.join(' — ') : 'Không rõ mẫu xe'
                    const filmText =
                      r.filmUsage ||
                      (r.filmUsageMeters !== null && r.filmUsageMeters !== undefined
                        ? formatFilmNumber(Number(r.filmUsageMeters))
                        : '—')

                    return (
                      <div
                        key={r.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setDrawerItem({ kind: 'CUT_JOB_V2', data: r })}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setDrawerItem({ kind: 'CUT_JOB_V2', data: r })
                          }
                        }}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '90px 1fr 160px 110px 110px 120px',
                          alignItems: 'center',
                          padding: '10px 16px',
                          borderBottom: idx === group.rows.length - 1 ? 'none' : '1px solid #EFEEEA',
                          font: "400 12px 'IBM Plex Sans', sans-serif",
                          background: '#FFFFFF',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = '#F6F4FD'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = '#FFFFFF'
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'IBM Plex Mono', monospace",
                            color: '#6E6D68',
                          }}
                        >
                          {timeStr}
                        </span>

                        <div
                          style={{
                            overflow: 'hidden',
                            paddingRight: 12,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <Tooltip title={modelText}>
                            <span
                              style={{
                                fontWeight: 500,
                                color: '#1E1D1A',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {modelText}
                            </span>
                          </Tooltip>
                          {isAdmin && !hideDealerFilter && r.dealerName && (
                            <span
                              style={{
                                flexShrink: 0,
                                fontSize: 10.5,
                                padding: '1px 6px',
                                borderRadius: 4,
                                background: '#F1EDFC',
                                color: '#6D28D9',
                              }}
                              onClick={e => {
                                if (r.dealerId && onSelectDealer) {
                                  e.stopPropagation()
                                  onSelectDealer(r.dealerId)
                                }
                              }}
                            >
                              {r.dealerName}
                            </span>
                          )}
                        </div>

                        <span
                          title={r.username || undefined}
                          style={{
                            color: onSelectUsername && r.username ? '#5B21B6' : '#6E6D68',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            paddingRight: 8,
                          }}
                          onClick={e => {
                            if (r.username && onSelectUsername) {
                              e.stopPropagation()
                              onSelectUsername(r.username, r.userId)
                            }
                          }}
                        >
                          {r.userFullName || r.username || '—'}
                        </span>

                        <span
                          style={{
                            textAlign: 'right',
                            fontFamily: "'IBM Plex Mono', monospace",
                            color: '#1E1D1A',
                          }}
                        >
                          {filmText}
                        </span>

                        <span
                          style={{
                            textAlign: 'right',
                            fontFamily: "'IBM Plex Mono', monospace",
                            color: '#6E6D68',
                          }}
                        >
                          {r.duration || '—'}
                        </span>

                        <span style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 11,
                              background: badge.bg,
                              font: "500 10.5px 'IBM Plex Sans', sans-serif",
                              color: badge.color,
                            }}
                          >
                            {badge.label}
                          </span>
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Phân trang */}
      {total > 0 && (!dealerPortalCompact || total > size) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            paddingTop: 4,
          }}
        >
          <span style={{ fontSize: 12, color: '#6E6D68' }}>
            {t('table.totalRecords', { total })}
          </span>
          <Pagination
            current={page + 1}
            pageSize={size}
            total={total}
            showSizeChanger
            pageSizeOptions={['20', '50', '100']}
            onChange={(nextPage, nextSize) => {
              setPage(nextPage - 1)
              setSize(nextSize)
            }}
          />
        </div>
      )}

      <ActivityDetailDrawer
        open={Boolean(drawerItem)}
        scope={scope}
        item={drawerItem}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  )
}
