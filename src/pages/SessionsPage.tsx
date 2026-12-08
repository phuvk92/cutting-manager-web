import React, { useCallback, useEffect, useState } from 'react'
import { Button, Card, Col, Input, Row, Select, Space, Switch, Table, Tooltip, message } from 'antd'
import { ReloadOutlined, SearchOutlined, ShopOutlined, UserOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import {
  ClientTypeTag,
  DeviceLicenseTag,
  PresenceTag,
  SessionStatusTag,
} from '@/components/common/SessionStatusTags'
import { DeviceRevokeButton } from '@/features/devices/DeviceRevokeButton'
import { UserModal } from '@/features/users/UserModal'
import { deviceService } from '@/services/devices/deviceService'
import { dealerService } from '@/services/dealers/dealerService'
import { userService } from '@/services/users/userService'
import { useAuthStore } from '@/stores/authStore'
import { DeviceStats, DeviceStatusFilter, SystemDevice } from '@/types/device'
import { PresenceStatus, SessionStatus } from '@/types/auth'
import { Dealer } from '@/types/dealer'
import { User } from '@/types/user'
import { extractErrorMessage } from '@/utils/error'
import { formatLastLoginVietnam, formatVietnamDateTime, VIETNAM_TIMEZONE } from '@/utils/activityTime'
import { formatRelativeTime } from '@/utils/formatters'

const PAGE_SIZE_OPTIONS = [10, 20, 50]
const SEARCH_DEBOUNCE_MS = 300

const emptyStats: DeviceStats = {
  activeNow: 0,
  registered: 0,
  usersAtLimit: 0,
  staleDevices: 0,
  onlineNow: 0,
  activeSessions: 0,
  onlineUsers: 0,
  revokedDevices: 0,
}

const statCardStyle: React.CSSProperties = {
  padding: '13px 16px',
  background: '#FBFBFA',
  border: '1px solid #E4E3DE',
  borderRadius: 6,
}

const statLabelStyle: React.CSSProperties = {
  font: "400 11.5px 'IBM Plex Sans', sans-serif",
  color: '#6E6D68',
}

const statValueStyle: React.CSSProperties = {
  marginTop: 6,
  font: "500 22px 'IBM Plex Mono', monospace",
}

export const SessionsPage: React.FC = () => {
  const { t } = useTranslation(['devices', 'common'])
  const { user: currentUser } = useAuthStore()
  const isAdmin = currentUser?.role === 'ADMIN'

  const [stats, setStats] = useState<DeviceStats>(emptyStats)
  const [devices, setDevices] = useState<SystemDevice[]>([])
  const [dealers, setDealers] = useState<Dealer[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingUser, setLoadingUser] = useState(false)
  const [revokingId, setRevokingId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [dealerId, setDealerId] = useState<number | undefined>(undefined)
  const [status, setStatus] = useState<DeviceStatusFilter>('ALL')
  const [presenceStatus, setPresenceStatus] = useState<PresenceStatus | 'ALL'>('ALL')
  const [sessionStatus, setSessionStatus] = useState<SessionStatus | 'ALL'>('ALL')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [totalElements, setTotalElements] = useState(0)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)

  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [userModalOpen, setUserModalOpen] = useState(false)

  const getDeviceDot = (device: SystemDevice): { color: string; title: string } => {
    if (device.status === 'REVOKED') {
      return { color: '#C2452D', title: t('dot.revoked') }
    }
    if (device.presenceStatus === 'ONLINE') {
      return { color: '#16A34A', title: 'Đang Online (phiên hiệu lực & heartbeat gần nhất)' }
    }
    if (device.sessionStatus === 'AUTHENTICATED') {
      return { color: '#2563EB', title: 'Phiên Keycloak còn hiệu lực nhưng không còn heartbeat online' }
    }
    if (device.sessionStatus === 'LOGGED_OUT') {
      return { color: '#8A8983', title: 'Đã đăng xuất' }
    }
    return { color: '#8A8983', title: t('dot.stale') }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(0)
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    if (!isAdmin) return
    dealerService
      .getAllDealers()
      .then(list => setDealers(list || []))
      .catch(err => message.error(extractErrorMessage(err, t('messages.dealersError'))))
  }, [isAdmin, t])

  const loadDevices = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await deviceService.getDevices({
        q: search || undefined,
        dealerId: isAdmin ? dealerId : undefined,
        status,
        presenceStatus: presenceStatus !== 'ALL' ? presenceStatus : undefined,
        sessionStatus: sessionStatus !== 'ALL' ? sessionStatus : undefined,
        page,
        size: pageSize,
        sortBy: 'lastSeenAt',
        sortDir: 'desc',
      })
      setDevices(res.content || [])
      setTotalElements(res.totalElements || 0)
      setLastUpdatedAt(new Date())
    } catch (err) {
      setError(extractErrorMessage(err, t('messages.loadError')))
      setDevices([])
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }, [search, dealerId, status, presenceStatus, sessionStatus, page, pageSize, isAdmin, t])

  const loadStats = useCallback(async () => {
    try {
      setStats(await deviceService.getStats())
    } catch (err) {
      message.error(extractErrorMessage(err, t('messages.statsError')))
    }
  }, [t])

  useEffect(() => {
    void Promise.resolve().then(loadDevices)
  }, [loadDevices])

  useEffect(() => {
    void Promise.resolve().then(loadStats)
  }, [loadStats])

  const reloadAll = useCallback(async () => {
    await Promise.all([loadDevices(), loadStats()])
  }, [loadDevices, loadStats])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void reloadAll()
      }
    }, 15_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void reloadAll()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [autoRefresh, reloadAll])

  const openUserModal = async (device: SystemDevice) => {
    if (!device.userId) return
    setLoadingUser(true)
    try {
      setEditingUser(await userService.getUserById(device.userId))
      setUserModalOpen(true)
    } catch (err) {
      message.error(extractErrorMessage(err, t('messages.openUserError')))
    } finally {
      setLoadingUser(false)
    }
  }

  const revokeDevice = async (device: SystemDevice) => {
    if (!device.userId || !device.deviceRegId) return
    setRevokingId(device.deviceRegId)
    try {
      await userService.revokeUserDevice(device.userId, device.deviceRegId)
      message.success(
        t('messages.revokeSuccess', {
          name: device.deviceName || t('columns.unknownDevice'),
          user: device.username || '',
        })
      )
      await reloadAll()
    } catch (err) {
      message.error(extractErrorMessage(err, t('messages.revokeError')))
    } finally {
      setRevokingId(null)
    }
  }

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setDealerId(undefined)
    setStatus('ALL')
    setPresenceStatus('ALL')
    setSessionStatus('ALL')
    setPage(0)
  }

  const columns: ColumnsType<SystemDevice> = [
    {
      title: t('columns.user'),
      key: 'user',
      render: (_: unknown, record: SystemDevice) => {
        const dot = getDeviceDot(record)
        return (
          <Button
            type="link"
            onClick={() => openUserModal(record)}
            loading={loadingUser}
            style={{ padding: 0, height: 'auto', textAlign: 'left' }}
          >
            <Space size={8}>
              <Tooltip title={dot.title}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: dot.color, display: 'inline-block' }} />
              </Tooltip>
              <span>
                <span style={{ display: 'block', fontWeight: 600, color: '#1B1B19' }}>
                  {record.fullName || record.username || t('columns.unknownUser')}
                </span>
                <span style={{ display: 'block', fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#6E6D68' }}>
                  @{record.username || '-'}
                </span>
              </span>
            </Space>
          </Button>
        )
      },
    },
    ...(isAdmin
      ? [
          {
            title: t('columns.dealer'),
            key: 'dealer',
            width: 175,
            render: (_: unknown, record: SystemDevice) =>
              record.dealerName ? (
                <Space size={6}>
                  <ShopOutlined style={{ color: '#6C3BD6' }} />
                  <span>{record.dealerName}</span>
                </Space>
              ) : (
                <span style={{ color: '#8A8983' }}>—</span>
              ),
          },
        ]
      : []),
    {
      title: t('columns.device'),
      key: 'device',
      width: 185,
      render: (_: unknown, record: SystemDevice) => (
        <div>
          <div style={{ fontWeight: 500, color: '#35342F' }}>{record.deviceName || t('columns.unknownDevice')}</div>
          <Space size={4} style={{ marginTop: 2 }}>
            <ClientTypeTag clientType={record.clientType || 'CUTTING_APP'} />
            <span style={{ fontSize: 11.5, color: '#6E6D68' }}>{record.platform || t('columns.unknownPlatform')}</span>
          </Space>
        </div>
      ),
    },
    {
      title: 'Hiện diện',
      key: 'presenceStatus',
      width: 120,
      render: (_: unknown, record: SystemDevice) => (
        <PresenceTag status={record.presenceStatus} verified={record.sessionVerified} />
      ),
    },
    {
      title: 'Trạng thái phiên',
      key: 'sessionStatus',
      width: 150,
      render: (_: unknown, record: SystemDevice) => (
        <SessionStatusTag status={record.sessionStatus} verified={record.sessionVerified} />
      ),
    },
    {
      title: 'Cấp phép thiết bị',
      key: 'deviceStatus',
      width: 145,
      render: (_: unknown, record: SystemDevice) => (
        <DeviceLicenseTag status={record.deviceStatus || record.status} />
      ),
    },
    {
      title: 'Đăng nhập / Đăng xuất / Hoạt động cuối (UTC+7)',
      key: 'timestamps',
      width: 230,
      render: (_: unknown, record: SystemDevice) => (
        <div style={{ fontSize: 11.5 }}>
          <div style={{ color: '#35342F' }}>
            Seen:{' '}
            <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
              {record.lastSeenAt
                ? `${formatRelativeTime(record.lastSeenAt)} · ${formatVietnamDateTime(record.lastSeenAt)}`
                : '—'}
            </span>
          </div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#475569' }}>
            Login: {formatLastLoginVietnam(record.lastLoginAt)}
          </div>
          {record.lastLogoutAt && (
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#64748B' }}>
              Logout: {formatVietnamDateTime(record.lastLogoutAt)}
            </div>
          )}
          {record.status === 'REVOKED' && (
            <div style={{ fontSize: 11, color: '#C2452D' }}>
              {t('columns.revokedBy', { by: record.revokedBy || '' })}
            </div>
          )}
        </div>
      ),
    },
    {
      title: t('columns.lastIp'),
      dataIndex: 'lastIp',
      key: 'lastIp',
      width: 125,
      render: (ip?: string | null) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#6E6D68' }}>{ip || '—'}</span>
      ),
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 120,
      align: 'center',
      render: (_: unknown, record: SystemDevice) =>
        record.status === 'ACTIVE' ? (
          <DeviceRevokeButton loading={revokingId === record.deviceRegId} onConfirm={() => revokeDevice(record)} />
        ) : (
          <span style={{ color: '#8A8983' }}>—</span>
        ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        extra={
          <Space size={12}>
            {lastUpdatedAt && (
              <span style={{ fontSize: 12, color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
                Cập nhật lúc {dayjs(lastUpdatedAt).tz(VIETNAM_TIMEZONE).format('HH:mm:ss')}
              </span>
            )}
            <Space size={6}>
              <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
              <span style={{ fontSize: 12.5, color: '#475569' }}>Tự làm mới 15s</span>
            </Space>
            <Button icon={<ReloadOutlined />} onClick={reloadAll} loading={loading}>
              {t('filters.refresh')}
            </Button>
          </Space>
        }
      />
      <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Thiết bị Online realtime</div>
            <div style={{ ...statValueStyle, color: '#16A34A' }}>
              {stats.onlineNow ?? stats.activeNow}
            </div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Phiên Keycloak hiệu lực</div>
            <div style={{ ...statValueStyle, color: '#2563EB' }}>
              {stats.activeSessions ?? 0}
            </div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>{t('stats.registered')}</div>
            <div style={statValueStyle}>{stats.registered}</div>
          </div>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Thiết bị đã thu hồi</div>
            <div style={{ ...statValueStyle, color: (stats.revokedDevices ?? 0) > 0 ? '#C2452D' : '#1B1B19' }}>
              {stats.revokedDevices ?? 0}
            </div>
          </div>
        </div>

        <Card style={{ borderRadius: 6, borderColor: '#E4E3DE' }} styles={{ body: { padding: 14 } }}>
          <Row gutter={[10, 10]} align="middle">
            <Col xs={24} md={isAdmin ? 6 : 8}>
              <Input
                placeholder={t('filters.searchPlaceholder')}
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                prefix={<SearchOutlined style={{ color: '#8A8983' }} />}
                allowClear
              />
            </Col>
            {isAdmin && (
              <Col xs={24} sm={12} md={5}>
                <Select
                  placeholder={t('filters.allDealers')}
                  value={dealerId}
                  onChange={value => {
                    setDealerId(value)
                    setPage(0)
                  }}
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  style={{ width: '100%' }}
                  options={dealers.map(d => ({ value: d.id, label: `${d.name} (${d.code})` }))}
                />
              </Col>
            )}
            <Col xs={12} sm={8} md={4}>
              <Select
                value={presenceStatus}
                onChange={value => {
                  setPresenceStatus(value)
                  setPage(0)
                }}
                style={{ width: '100%' }}
                options={[
                  { value: 'ALL', label: 'Mọi hiện diện' },
                  { value: 'ONLINE', label: 'Đang Online' },
                  { value: 'OFFLINE', label: 'Offline' },
                  { value: 'UNKNOWN', label: 'Chưa xác minh' },
                ]}
              />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Select
                value={sessionStatus}
                onChange={value => {
                  setSessionStatus(value)
                  setPage(0)
                }}
                style={{ width: '100%' }}
                options={[
                  { value: 'ALL', label: 'Mọi trạng thái phiên' },
                  { value: 'AUTHENTICATED', label: 'Phiên còn hiệu lực' },
                  { value: 'LOGGED_OUT', label: 'Đã đăng xuất' },
                  { value: 'EXPIRED', label: 'Hết hạn' },
                  { value: 'REVOKED', label: 'Đã thu hồi' },
                ]}
              />
            </Col>
            <Col xs={12} sm={8} md={3}>
              <Select
                value={status}
                onChange={value => {
                  setStatus(value)
                  setPage(0)
                }}
                style={{ width: '100%' }}
                options={[
                  { value: 'ALL', label: t('filters.all') },
                  { value: 'ACTIVE', label: t('filters.activeOnly') },
                  { value: 'REVOKED', label: t('filters.revokedOnly') },
                ]}
              />
            </Col>
            <Col flex="auto" style={{ textAlign: 'right' }}>
              <Button icon={<UserOutlined />} onClick={resetFilters}>
                {t('filters.reset')}
              </Button>
            </Col>
          </Row>
        </Card>

        {error && (
          <ErrorState
            message={t('messages.loadError')}
            description={error}
            onRetry={reloadAll}
          />
        )}

        <Table<SystemDevice>
          columns={columns}
          dataSource={devices}
          rowKey="deviceRegId"
          loading={loading}
          scroll={{ x: 1120 }}
          pagination={{
            current: page + 1,
            pageSize,
            total: totalElements,
            showSizeChanger: true,
            pageSizeOptions: PAGE_SIZE_OPTIONS,
            showTotal: total => t('filters.totalDevices', { total }),
          }}
          onChange={pagination => {
            setPage((pagination.current || 1) - 1)
            setPageSize(pagination.pageSize || pageSize)
          }}
          locale={{
            emptyText: (
              <EmptyState
                description={
                  search || dealerId || status !== 'ALL' || presenceStatus !== 'ALL' || sessionStatus !== 'ALL'
                    ? t('filters.emptyFiltered')
                    : t('filters.emptyInitial')
                }
              />
            ),
          }}
          bordered
          size="middle"
        />
      </div>

      <UserModal
        open={userModalOpen}
        user={editingUser}
        onClose={() => setUserModalOpen(false)}
        onSuccess={reloadAll}
      />
    </div>
  )
}
