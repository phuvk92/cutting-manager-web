import React, { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  message,
} from 'antd'
import {
  ClearOutlined,
  DownloadOutlined,
  FilterOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import dayjs from 'dayjs'
import {
  ActivityDrawerItem,
  ActivityFilterState,
  ActivityScope,
  DatePresetKey,
  LoginSessionEvent,
  PresenceStatus,
  SessionStatus,
  SessionSummaryV2,
  SystemDevice,
  User,
} from '@/types/activityHistory'
import { Dealer } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import {
  formatLastLoginVietnam,
  formatVietnamDateTime,
  getUtcDateRangeForPreset,
  VIETNAM_TIMEZONE,
} from '@/utils/activityTime'
import { formatRelativeTime } from '@/utils/formatters'
import { extractErrorMessage } from '@/utils/error'
import {
  ClientTypeTag,
  DeviceLicenseTag,
  PresenceTag,
  SessionEventTag,
  SessionStatusTag,
} from '@/components/common/SessionStatusTags'
import { ActivityDetailDrawer } from './ActivityDetailDrawer'

const { RangePicker } = DatePicker

interface LoginDeviceActivityTableProps {
  scope: ActivityScope
  initialUsername?: string
  initialDealerId?: number
  hideDealerFilter?: boolean
  onSelectUsername?: (username: string, userId?: number | null) => void
  onSelectDealer?: (dealerId: number) => void
}

type ViewMode = 'EVENTS' | 'USERS' | 'DEVICES'

export const LoginDeviceActivityTable: React.FC<LoginDeviceActivityTableProps> = ({
  scope,
  initialUsername,
  initialDealerId,
  hideDealerFilter = false,
  onSelectUsername,
  onSelectDealer,
}) => {
  const { t } = useTranslation('activityHistory')
  const isAdmin = scope.role === 'ADMIN'

  const [mode, setMode] = useState<ViewMode>('EVENTS')
  const [filter, setFilter] = useState<ActivityFilterState>(() => ({
    datePreset: 'all',
    username: initialUsername,
    dealerId: isAdmin ? initialDealerId : undefined,
    presenceStatus: 'ALL',
    sessionStatus: 'ALL',
    clientType: 'ALL',
    eventType: 'ALL',
    status: 'ALL',
  }))

  const [events, setEvents] = useState<LoginSessionEvent[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [devices, setDevices] = useState<SystemDevice[]>([])
  const [summary, setSummary] = useState<SessionSummaryV2 | null>(null)
  const [dealers, setDealers] = useState<Dealer[]>([])
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drawerItem, setDrawerItem] = useState<ActivityDrawerItem | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)

  useEffect(() => {
    setFilter(prev => ({
      ...prev,
      username: initialUsername ?? prev.username,
      dealerId: isAdmin ? (initialDealerId ?? prev.dealerId) : undefined,
    }))
    setPage(0)
  }, [initialUsername, initialDealerId, isAdmin])

  useEffect(() => {
    if (!isAdmin || hideDealerFilter) return
    const controller = new AbortController()
    activityHistoryService
      .getDealersForFilter(scope, controller.signal)
      .then(list => setDealers(list || []))
      .catch(() => {})
    return () => controller.abort()
  }, [isAdmin, hideDealerFilter, scope])

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)
      try {
        const searchTerm = (filter.keyword || filter.username)?.trim() || undefined
        const effectiveDealerId = isAdmin ? filter.dealerId : undefined

        const summaryPromise = activityHistoryService
          .getSessionSummary(scope, effectiveDealerId, signal)
          .then(s => setSummary(s))
          .catch(() => {})

        if (mode === 'EVENTS') {
          const [res] = await Promise.all([
            activityHistoryService.getLoginSessionHistory(
              scope,
              {
                q: filter.keyword?.trim() || undefined,
                username: filter.username?.trim() || undefined,
                dealerId: effectiveDealerId,
                clientType: filter.clientType !== 'ALL' ? filter.clientType : undefined,
                eventType: filter.eventType !== 'ALL' ? filter.eventType : undefined,
                result: filter.status !== 'ALL' ? filter.status : undefined,
                from: filter.from,
                to: filter.to,
                page,
                size: pageSize,
              },
              signal
            ),
            summaryPromise,
          ])
          setEvents(res.content || [])
          setTotalElements(res.totalElements || 0)
        } else if (mode === 'USERS') {
          const [res] = await Promise.all([
            activityHistoryService.getUsersActivity(
              scope,
              {
                search: searchTerm,
                dealerId: effectiveDealerId,
                presenceStatus: filter.presenceStatus,
                sessionStatus: filter.sessionStatus,
                page,
                size: pageSize,
                sortBy: 'lastLoginAt',
                sortDirection: 'DESC',
              },
              signal
            ),
            summaryPromise,
          ])
          setUsers(res.content || [])
          setTotalElements(res.totalElements || 0)
        } else {
          const [res] = await Promise.all([
            activityHistoryService.getDevicesActivity(
              scope,
              {
                q: searchTerm,
                dealerId: effectiveDealerId,
                status: 'ALL',
                presenceStatus: filter.presenceStatus,
                sessionStatus: filter.sessionStatus,
                page,
                size: pageSize,
                sortBy: 'lastSeenAt',
                sortDir: 'desc',
              },
              signal
            ),
            summaryPromise,
          ])
          setDevices(res.content || [])
          setTotalElements(res.totalElements || 0)
        }
        setLastUpdatedAt(new Date())
      } catch (err) {
        if (!axios.isCancel(err)) {
          setError(extractErrorMessage(err))
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [scope, isAdmin, mode, filter, page, pageSize]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData, refreshTick])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        setRefreshTick(x => x + 1)
      }
    }, 15_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setRefreshTick(x => x + 1)
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [autoRefresh])

  const handlePresetChange = (preset: DatePresetKey) => {
    const bounds = getUtcDateRangeForPreset(preset)
    setFilter(prev => ({
      ...prev,
      datePreset: preset,
      from: bounds.from,
      to: bounds.to,
    }))
    setPage(0)
  }

  const handleRangeChange = (dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null) => {
    const start = dates?.[0]
    const end = dates?.[1]
    if (!start || !end) {
      setFilter(prev => ({ ...prev, datePreset: 'all', from: undefined, to: undefined }))
    } else {
      setFilter(prev => ({
        ...prev,
        datePreset: 'custom',
        from: dayjs.tz(start.format('YYYY-MM-DD') + 'T00:00:00', VIETNAM_TIMEZONE)
          .utc()
          .format('YYYY-MM-DDTHH:mm:ss[Z]'),
        to: dayjs.tz(end.format('YYYY-MM-DD') + 'T23:59:59', VIETNAM_TIMEZONE)
          .utc()
          .format('YYYY-MM-DDTHH:mm:ss[Z]'),
      }))
    }
    setPage(0)
  }

  const handleReset = () => {
    setFilter({
      datePreset: 'all',
      username: initialUsername,
      dealerId: isAdmin ? initialDealerId : undefined,
      presenceStatus: 'ALL',
      sessionStatus: 'ALL',
      clientType: 'ALL',
      eventType: 'ALL',
      status: 'ALL',
    })
    setPage(0)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      if (mode === 'EVENTS') {
        await activityExportService.exportLoginHistoryServerCsv(scope, {
          q: filter.keyword?.trim() || undefined,
          username: filter.username?.trim() || undefined,
          dealerId: isAdmin ? filter.dealerId : undefined,
          clientType: filter.clientType !== 'ALL' ? filter.clientType : undefined,
          eventType: filter.eventType !== 'ALL' ? filter.eventType : undefined,
          result: filter.status !== 'ALL' ? filter.status : undefined,
          from: filter.from,
          to: filter.to,
        })
        message.success('Đã xuất lịch sử đăng nhập & phiên (CSV)')
      } else if (mode === 'DEVICES') {
        activityExportService.exportDevicesActivityCsv(scope, devices)
        message.success('Đã xuất danh sách thiết bị & trạng thái phiên realtime (CSV)')
      } else {
        message.info('Chuyển sang tab Lịch sử Đăng nhập & Phiên hoặc Thiết bị để xuất CSV')
      }
    } catch (err) {
      message.error(extractErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const eventColumns: ColumnsType<LoginSessionEvent> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 55,
      render: (_: unknown, __: LoginSessionEvent, idx: number) => (
        <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {page * pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: 'Thời gian (UTC+7)',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (val: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#111827' }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    {
      title: t('table.username'),
      dataIndex: 'username',
      key: 'username',
      width: 145,
      render: (val?: string | null, rec?: LoginSessionEvent) =>
        val ? (
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
            onClick={e => {
              e.stopPropagation()
              onSelectUsername?.(val, rec?.userId)
            }}
          >
            {val}
          </Button>
        ) : (
          '—'
        ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 90,
      render: (role?: string | null) =>
        role ? <Tag color={role === 'ADMIN' ? 'red' : role === 'AGENT' ? 'purple' : 'blue'}>{role}</Tag> : '—',
    },
    ...(isAdmin
      ? [
          {
            title: t('table.dealer'),
            key: 'dealerName',
            width: 155,
            render: (_: unknown, rec: LoginSessionEvent) =>
              rec.dealerName ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, color: '#2563EB' }}
                  onClick={e => {
                    e.stopPropagation()
                    if (rec.dealerId) onSelectDealer?.(rec.dealerId)
                  }}
                >
                  {rec.dealerName}
                </Button>
              ) : (
                <span style={{ color: '#64748B' }}>—</span>
              ),
          },
        ]
      : []),
    {
      title: 'Sự kiện',
      key: 'eventType',
      width: 185,
      render: (_: unknown, rec) => <SessionEventTag eventType={rec.eventType} result={rec.result} />,
    },
    {
      title: 'Kết quả',
      dataIndex: 'result',
      key: 'result',
      width: 100,
      render: (res: string) => <Tag color={res === 'SUCCESS' ? 'success' : 'error'}>{res}</Tag>,
    },
    {
      title: 'Client',
      key: 'clientType',
      width: 120,
      render: (_: unknown, rec) => (
        <Space size={4}>
          <ClientTypeTag clientType={rec.clientType} />
          {rec.clientVersion && (
            <span style={{ fontSize: 11, color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
              {rec.clientVersion}
            </span>
          )}
        </Space>
      ),
    },
    {
      title: 'Thiết bị / IP',
      key: 'deviceIp',
      width: 180,
      render: (_: unknown, rec) => (
        <div>
          <div style={{ fontSize: 12.5, color: '#111827' }}>{rec.deviceName || (rec.clientType === 'WEB' ? 'Trình duyệt Web' : '—')}</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#64748B' }}>
            {rec.ipAddress || '—'}
          </div>
        </div>
      ),
    },
    {
      title: 'Chi tiết',
      dataIndex: 'details',
      key: 'details',
      ellipsis: true,
      render: (v?: string | null, rec?: LoginSessionEvent) => (
        <span style={{ fontSize: 12, color: '#475569' }}>
          {v || rec?.errorCode || '—'}
        </span>
      ),
    },
  ]

  const userColumns: ColumnsType<User> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 55,
      render: (_: unknown, __: User, idx: number) => (
        <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {page * pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: t('table.username'),
      dataIndex: 'username',
      key: 'username',
      width: 155,
      render: (val: string, rec) => (
        <div>
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
            onClick={e => {
              e.stopPropagation()
              onSelectUsername?.(val, rec.id)
            }}
          >
            {val}
          </Button>
          {rec.fullName && <div style={{ fontSize: 11.5, color: '#64748B' }}>{rec.fullName}</div>}
        </div>
      ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      width: 90,
      render: (role: string) => <Tag color={role === 'ADMIN' ? 'red' : role === 'AGENT' ? 'purple' : 'blue'}>{role}</Tag>,
    },
    ...(isAdmin
      ? [
          {
            title: t('table.dealer'),
            key: 'dealerName',
            width: 150,
            render: (_: unknown, rec: User) =>
              rec.dealerName ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, color: '#2563EB' }}
                  onClick={e => {
                    e.stopPropagation()
                    if (rec.dealerId) onSelectDealer?.(rec.dealerId)
                  }}
                >
                  {rec.dealerName}
                </Button>
              ) : (
                <span style={{ color: '#64748B' }}>—</span>
              ),
          },
        ]
      : []),
    {
      title: 'Hiện diện',
      key: 'presenceStatus',
      width: 125,
      render: (_: unknown, rec) => <PresenceTag status={rec.presenceStatus} verified={rec.sessionVerified} />,
    },
    {
      title: 'Trạng thái phiên',
      key: 'sessionStatus',
      width: 165,
      render: (_: unknown, rec) => (
        <Space size={4} wrap>
          <SessionStatusTag status={rec.sessionStatus} verified={rec.sessionVerified} />
          {(rec.activeSessionCount ?? 0) > 0 && (
            <Tag color="blue" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
              {rec.activeSessionCount} phiên
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Client đang mở',
      key: 'clientTypes',
      width: 135,
      render: (_: unknown, rec) =>
        rec.clientTypes && rec.clientTypes.length > 0 ? (
          <Space size={4} wrap>
            {rec.clientTypes.map(ct => (
              <ClientTypeTag key={ct} clientType={ct} />
            ))}
          </Space>
        ) : (
          <span style={{ color: '#94A3B8' }}>—</span>
        ),
    },
    {
      title: 'Đăng nhập gần nhất (UTC+7)',
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 175,
      render: (val?: string | null) =>
        val ? (
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#111827' }}>
            {formatVietnamDateTime(val)}
          </span>
        ) : (
          <Tag color="default">Chưa ghi nhận đăng nhập</Tag>
        ),
    },
    {
      title: 'Đăng xuất / Hoạt động cuối',
      key: 'lastSeenLogout',
      width: 185,
      render: (_: unknown, rec) => (
        <div style={{ fontSize: 11.5 }}>
          <div>
            Seen:{' '}
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#111827' }}>
              {rec.lastSeenAt ? `${formatRelativeTime(rec.lastSeenAt)} (${formatVietnamDateTime(rec.lastSeenAt)})` : '—'}
            </span>
          </div>
          {rec.lastLogoutAt && (
            <div style={{ color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
              Logout: {formatVietnamDateTime(rec.lastLogoutAt)}
            </div>
          )}
        </div>
      ),
    },
  ]

  const deviceColumns: ColumnsType<SystemDevice> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 55,
      render: (_: unknown, __: SystemDevice, idx: number) => (
        <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {page * pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: t('table.username'),
      dataIndex: 'username',
      key: 'username',
      width: 140,
      render: (val?: string | null, rec?: SystemDevice) =>
        val ? (
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
            onClick={e => {
              e.stopPropagation()
              onSelectUsername?.(val, rec?.userId)
            }}
          >
            {val}
          </Button>
        ) : (
          'Không có dữ liệu'
        ),
    },
    ...(isAdmin
      ? [
          {
            title: t('table.dealer'),
            key: 'dealerName',
            width: 145,
            render: (_: unknown, rec: SystemDevice) =>
              rec.dealerName ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, color: '#2563EB' }}
                  onClick={e => {
                    e.stopPropagation()
                    if (rec.dealerId) onSelectDealer?.(rec.dealerId)
                  }}
                >
                  {rec.dealerName}
                </Button>
              ) : (
                <span style={{ color: '#64748B' }}>—</span>
              ),
          },
        ]
      : []),
    {
      title: 'Thiết bị / Client',
      key: 'device',
      width: 185,
      render: (_: unknown, rec) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{rec.deviceName || 'Thiết bị chưa đặt tên'}</div>
          <Space size={4} style={{ marginTop: 2 }}>
            <ClientTypeTag clientType={rec.clientType || 'CUTTING_APP'} />
            <span style={{ fontSize: 11.5, color: '#64748B' }}>{rec.platform || ''}</span>
          </Space>
        </div>
      ),
    },
    {
      title: 'Hiện diện',
      key: 'presenceStatus',
      width: 120,
      render: (_: unknown, rec) => <PresenceTag status={rec.presenceStatus} verified={rec.sessionVerified} />,
    },
    {
      title: 'Trạng thái phiên',
      key: 'sessionStatus',
      width: 150,
      render: (_: unknown, rec) => <SessionStatusTag status={rec.sessionStatus} verified={rec.sessionVerified} />,
    },
    {
      title: 'Cấp phép thiết bị',
      key: 'deviceStatus',
      width: 140,
      render: (_: unknown, rec) => <DeviceLicenseTag status={rec.deviceStatus || rec.status} />,
    },
    {
      title: 'Đăng nhập / Hoạt động cuối (UTC+7)',
      key: 'timestamps',
      width: 210,
      render: (_: unknown, rec) => (
        <div style={{ fontSize: 11.5 }}>
          <div>
            Seen:{' '}
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
              {rec.lastSeenAt ? `${formatRelativeTime(rec.lastSeenAt)} · ${formatVietnamDateTime(rec.lastSeenAt)}` : '—'}
            </span>
          </div>
          <div style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace" }}>
            Login: {formatLastLoginVietnam(rec.lastLoginAt)}
          </div>
          {rec.lastLogoutAt && (
            <div style={{ color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
              Logout: {formatVietnamDateTime(rec.lastLogoutAt)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'IP gần nhất',
      dataIndex: 'lastIp',
      key: 'lastIp',
      width: 125,
      render: (ip?: string | null) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{ip || '—'}</span>
      ),
    },
  ]

  const rangeValue: [dayjs.Dayjs, dayjs.Dayjs] | null =
    filter.from && filter.to ? [dayjs(filter.from), dayjs(filter.to)] : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Realtime Summary Strip */}
      {summary && (
        <Row gutter={[10, 10]}>
          <Col xs={12} sm={8} md={4}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Đang Online</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#16A34A', fontFamily: "'IBM Plex Mono', monospace" }}>
                {summary.onlineUsers}
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={8} md={5}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Phiên Keycloak hiệu lực</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#2563EB', fontFamily: "'IBM Plex Mono', monospace" }}>
                {summary.activeSessionsCount}
                <span style={{ fontSize: 11, fontWeight: 400, color: '#64748B', marginLeft: 6 }}>
                  (Web: {summary.webActiveSessionsCount} · App: {summary.cuttingAppActiveSessionsCount})
                </span>
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Đã đăng xuất</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#475569', fontFamily: "'IBM Plex Mono', monospace" }}>
                {summary.loggedOutUsers}
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Chưa từng đăng nhập</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
                {summary.neverLoggedInUsers}
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={8} md={4}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Thiết bị bị thu hồi</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#DC2626', fontFamily: "'IBM Plex Mono', monospace" }}>
                {summary.revokedDevices}
              </div>
            </Card>
          </Col>
          <Col xs={12} sm={8} md={3}>
            <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB' }} styles={{ body: { padding: '10px 12px' } }}>
              <div style={{ fontSize: 11.5, color: '#64748B' }}>Keycloak Realtime</div>
              <div style={{ marginTop: 4 }}>
                {summary.keycloakVerified ? (
                  <Tag color="success">Đã xác minh</Tag>
                ) : (
                  <Tooltip title="Không kết nối được Keycloak Admin API — hiển thị Chưa xác minh">
                    <Tag color="warning">Chưa xác minh</Tag>
                  </Tooltip>
                )}
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* Mode switcher & Auto-refresh header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Segmented
          value={mode}
          onChange={v => {
            setMode(v as ViewMode)
            setPage(0)
          }}
          options={[
            { label: 'Lịch sử Đăng nhập & Phiên', value: 'EVENTS' },
            { label: 'Trạng thái Tài khoản Realtime', value: 'USERS' },
            { label: 'Thiết bị Máy cắt', value: 'DEVICES' },
          ]}
        />
        <Space size={10} wrap>
          {lastUpdatedAt && (
            <span style={{ fontSize: 12, color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
              Cập nhật lúc {dayjs(lastUpdatedAt).tz(VIETNAM_TIMEZONE).format('HH:mm:ss')}
            </span>
          )}
          <Space size={6}>
            <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
            <span style={{ fontSize: 12.5, color: '#475569' }}>Tự làm mới 15s</span>
          </Space>
        </Space>
      </div>

      {/* Filters */}
      <Card size="small" style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8 }} styles={{ body: { padding: 12 } }}>
        <Row gutter={[10, 10]} align="middle">
          <Col xs={24} sm={12} md={6} lg={5}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: '#64748B' }} />}
              placeholder="Tìm username, thiết bị, IP..."
              value={filter.keyword}
              onChange={e => setFilter(prev => ({ ...prev, keyword: e.target.value }))}
              onPressEnter={() => {
                setPage(0)
                setRefreshTick(x => x + 1)
              }}
            />
          </Col>

          {isAdmin && !hideDealerFilter && (
            <Col xs={24} sm={12} md={5} lg={4}>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={t('filters.dealerPlaceholder')}
                style={{ width: '100%' }}
                value={filter.dealerId}
                onChange={val => {
                  setFilter(prev => ({ ...prev, dealerId: val }))
                  setPage(0)
                }}
                options={dealers.map(d => ({
                  value: d.id,
                  label: `${d.name}${d.code ? ` (${d.code})` : ''}`,
                }))}
              />
            </Col>
          )}

          {mode === 'EVENTS' ? (
            <>
              <Col xs={12} sm={6} md={4} lg={3}>
                <Select
                  style={{ width: '100%' }}
                  value={filter.datePreset}
                  onChange={v => handlePresetChange(v as DatePresetKey)}
                  options={[
                    { value: 'all', label: t('filters.presets.all') },
                    { value: 'today', label: t('filters.presets.today') },
                    { value: 'yesterday', label: t('filters.presets.yesterday') },
                    { value: 'last7days', label: t('filters.presets.last7days') },
                    { value: 'last30days', label: t('filters.presets.last30days') },
                    { value: 'custom', label: t('filters.presets.custom') },
                  ]}
                />
              </Col>
              <Col xs={24} sm={12} md={6} lg={5}>
                <RangePicker
                  style={{ width: '100%' }}
                  value={rangeValue}
                  onChange={handleRangeChange}
                  format="DD/MM/YYYY"
                  placeholder={['Từ ngày', 'Đến ngày']}
                />
              </Col>
              <Col xs={12} sm={6} md={4} lg={3}>
                <Select
                  style={{ width: '100%' }}
                  value={filter.clientType || 'ALL'}
                  onChange={val => {
                    setFilter(prev => ({ ...prev, clientType: val }))
                    setPage(0)
                  }}
                  options={[
                    { value: 'ALL', label: 'Tất cả Client' },
                    { value: 'WEB', label: 'Web Portal' },
                    { value: 'CUTTING_APP', label: 'App cắt' },
                  ]}
                />
              </Col>
              <Col xs={12} sm={6} md={4} lg={4}>
                <Select
                  style={{ width: '100%' }}
                  value={filter.eventType || 'ALL'}
                  onChange={val => {
                    setFilter(prev => ({ ...prev, eventType: val }))
                    setPage(0)
                  }}
                  options={[
                    { value: 'ALL', label: 'Tất cả sự kiện' },
                    { value: 'LOGIN_SUCCESS', label: 'Đăng nhập thành công' },
                    { value: 'LOGIN_FAILED', label: 'Đăng nhập thất bại' },
                    { value: 'LOGOUT', label: 'Đăng xuất' },
                    { value: 'DEVICE_REGISTERED', label: 'Đăng ký thiết bị' },
                    { value: 'DEVICE_REVOKED', label: 'Thu hồi thiết bị' },
                    { value: 'SESSION_REVOKED', label: 'Thu hồi phiên' },
                  ]}
                />
              </Col>
            </>
          ) : (
            <>
              <Col xs={12} sm={6} md={4} lg={3}>
                <Select
                  style={{ width: '100%' }}
                  value={filter.presenceStatus || 'ALL'}
                  onChange={val => {
                    setFilter(prev => ({ ...prev, presenceStatus: val as PresenceStatus | 'ALL' }))
                    setPage(0)
                  }}
                  options={[
                    { value: 'ALL', label: 'Mọi hiện diện' },
                    { value: 'ONLINE', label: 'Đang Online' },
                    { value: 'OFFLINE', label: 'Offline' },
                    { value: 'UNKNOWN', label: 'Chưa xác minh' },
                  ]}
                />
              </Col>
              <Col xs={12} sm={6} md={5} lg={4}>
                <Select
                  style={{ width: '100%' }}
                  value={filter.sessionStatus || 'ALL'}
                  onChange={val => {
                    setFilter(prev => ({ ...prev, sessionStatus: val as SessionStatus | 'ALL' }))
                    setPage(0)
                  }}
                  options={[
                    { value: 'ALL', label: 'Mọi trạng thái phiên' },
                    { value: 'AUTHENTICATED', label: 'Phiên còn hiệu lực' },
                    { value: 'LOGGED_OUT', label: 'Đã đăng xuất' },
                    { value: 'EXPIRED', label: 'Hết hạn' },
                    { value: 'REVOKED', label: 'Đã thu hồi' },
                    { value: 'UNKNOWN', label: 'Chưa xác minh' },
                  ]}
                />
              </Col>
            </>
          )}

          <Col flex="auto" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Space wrap size={8}>
              <Button
                type="primary"
                icon={<FilterOutlined />}
                loading={loading}
                onClick={() => {
                  setPage(0)
                  setRefreshTick(x => x + 1)
                }}
                style={{ background: '#2563EB', borderColor: '#2563EB' }}
              >
                {t('filters.apply')}
              </Button>
              <Button icon={<ClearOutlined />} disabled={loading} onClick={handleReset}>
                {t('filters.reset')}
              </Button>
              <Tooltip title={t('filters.refresh')}>
                <Button icon={<ReloadOutlined />} loading={loading} onClick={() => setRefreshTick(x => x + 1)} />
              </Tooltip>
              {mode !== 'USERS' && (
                <Button
                  icon={<DownloadOutlined />}
                  loading={exporting}
                  onClick={handleExport}
                  style={{ borderColor: '#2563EB', color: '#2563EB' }}
                >
                  {t('filters.exportCsv')}
                </Button>
              )}
            </Space>
          </Col>
        </Row>
      </Card>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => setRefreshTick(x => x + 1)}>
              {t('retry')}
            </Button>
          }
        />
      )}

      {mode === 'EVENTS' ? (
        <Table
          rowKey="id"
          size="small"
          sticky
          loading={loading}
          columns={eventColumns}
          dataSource={events}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          scroll={{ x: 1080 }}
          onChange={(p: TablePaginationConfig) => {
            setPage((p.current ?? 1) - 1)
            setPageSize(p.pageSize ?? 20)
          }}
          onRow={rec => ({
            onClick: () => setDrawerItem({ kind: 'SESSION_EVENT', data: rec }),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            current: page + 1,
            pageSize,
            total: totalElements,
            showSizeChanger: true,
            pageSizeOptions: ['20', '50', '100'],
            showTotal: total => t('table.totalRecords', { total }),
          }}
        />
      ) : mode === 'USERS' ? (
        <Table
          rowKey="id"
          size="small"
          sticky
          loading={loading}
          columns={userColumns}
          dataSource={users}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          scroll={{ x: 1080 }}
          onChange={(p: TablePaginationConfig) => {
            setPage((p.current ?? 1) - 1)
            setPageSize(p.pageSize ?? 20)
          }}
          onRow={rec => ({
            onClick: () => setDrawerItem({ kind: 'USER_LOGIN', data: rec }),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            current: page + 1,
            pageSize,
            total: totalElements,
            showSizeChanger: true,
            pageSizeOptions: ['20', '50', '100'],
            showTotal: total => t('table.totalRecords', { total }),
          }}
        />
      ) : (
        <Table
          rowKey="deviceRegId"
          size="small"
          sticky
          loading={loading}
          columns={deviceColumns}
          dataSource={devices}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          scroll={{ x: 1120 }}
          onChange={(p: TablePaginationConfig) => {
            setPage((p.current ?? 1) - 1)
            setPageSize(p.pageSize ?? 20)
          }}
          onRow={rec => ({
            onClick: () => setDrawerItem({ kind: 'DEVICE_ACTIVITY', data: rec }),
            style: { cursor: 'pointer' },
          })}
          pagination={{
            current: page + 1,
            pageSize,
            total: totalElements,
            showSizeChanger: true,
            pageSizeOptions: ['20', '50', '100'],
            showTotal: total => t('table.totalRecords', { total }),
          }}
        />
      )}

      <ActivityDetailDrawer
        open={drawerItem !== null}
        item={drawerItem}
        scope={scope}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  )
}
