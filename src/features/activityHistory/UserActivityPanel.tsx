import React, { useEffect, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Drawer, Empty, Row, Space, Table, Tabs, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  DesktopOutlined,
  ExportOutlined,
  FileImageOutlined,
  HistoryOutlined,
  LoginOutlined,
  ScissorOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import {
  ActivityScope,
  LoginSessionEvent,
  User,
  UserSessionDetailV2,
} from '@/types/activityHistory'
import { UserDevice } from '@/types/user'
import type { KeycloakSessionInfo } from '@/types/device'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { formatLastLoginVietnam, formatVietnamDateTime } from '@/utils/activityTime'
import { extractErrorMessage } from '@/utils/error'
import {
  ClientTypeTag,
  DeviceLicenseTag,
  PresenceTag,
  SessionEventTag,
  SessionStatusTag,
} from '@/components/common/SessionStatusTags'
import { SvgAccessHistoryTable } from './SvgAccessHistoryTable'
import { ActivityHistoryTable } from './ActivityHistoryTable'
import { CreditTransactionTable } from './CreditTransactionTable'

interface UserActivityPanelProps {
  scope: ActivityScope
  user: User
  onOpenFullHistory?: (user: User) => void
}

export const UserActivityPanel: React.FC<UserActivityPanelProps> = ({
  scope,
  user,
  onOpenFullHistory,
}) => {
  const { t } = useTranslation('activityHistory')
  const isAdmin = scope.role === 'ADMIN'

  const [detailUser, setDetailUser] = useState<User>(user)
  const [sessionDetail, setSessionDetail] = useState<UserSessionDetailV2 | null>(null)
  const [devices, setDevices] = useState<UserDevice[]>([])
  const [loginEvents, setLoginEvents] = useState<LoginSessionEvent[]>([])
  const [savedFilesTotal, setSavedFilesTotal] = useState<number | null>(null)
  const [ledgerTotal, setLedgerTotal] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    setDetailUser(user)
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    const tasks: Promise<void>[] = [
      activityHistoryService
        .getUserById(scope, user.id, controller.signal)
        .then(u => setDetailUser(u))
        .catch(() => {}),
      activityHistoryService
        .getUserSessionDetail(scope, user.id, controller.signal)
        .then(s => setSessionDetail(s))
        .catch(() => setSessionDetail(null)),
      activityHistoryService
        .getUserDevices(scope, user.id, controller.signal)
        .then(devs => setDevices(devs || []))
        .catch(err => {
          if (!axios.isCancel(err)) setError(extractErrorMessage(err))
        }),
      activityHistoryService
        .getLoginSessionHistory(scope, { userId: user.id, page: 0, size: 20 }, controller.signal)
        .then(p => setLoginEvents(p.content || []))
        .catch(() => setLoginEvents([])),
      activityHistoryService
        .getUserFilesV2(scope, { userId: user.id, page: 0, size: 1 }, controller.signal)
        .then(p => setSavedFilesTotal(p.totalElements ?? 0))
        .catch(() => setSavedFilesTotal(null)),
    ]

    if (isAdmin) {
      tasks.push(
        activityHistoryService
          .getCutQuotaLedger(scope, { userId: user.id, page: 0, size: 1 }, controller.signal)
          .then(p => setLedgerTotal(p.totalElements ?? 0))
          .catch(() => setLedgerTotal(null))
      )
    }

    Promise.all(tasks).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })

    return () => controller.abort()
  }, [scope, user, isAdmin, reloadTick])

  const deviceColumns: ColumnsType<UserDevice> = [
    {
      title: 'Thiết bị',
      key: 'name',
      render: (_: unknown, rec) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{rec.name || 'Thiết bị chưa đặt tên'}</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: '#475569' }}>
            ID: {rec.deviceId ? `${rec.deviceId.slice(0, 12)}...` : '—'}
          </div>
        </div>
      ),
    },
    {
      title: 'Hiện diện',
      key: 'presenceStatus',
      width: 110,
      render: (_: unknown, rec) => (
        <PresenceTag status={rec.presenceStatus} verified={sessionDetail?.keycloakVerified} />
      ),
    },
    {
      title: 'Phiên',
      key: 'sessionStatus',
      width: 140,
      render: (_: unknown, rec) => (
        <SessionStatusTag status={rec.sessionStatus} verified={sessionDetail?.keycloakVerified} />
      ),
    },
    {
      title: 'Cấp phép',
      key: 'deviceStatus',
      width: 135,
      render: (_: unknown, rec) => <DeviceLicenseTag status={rec.deviceStatus || rec.status} />,
    },
    {
      title: 'IP / Thời gian (UTC+7)',
      key: 'timestamps',
      width: 185,
      render: (_: unknown, rec) => (
        <div style={{ fontSize: 11.5, fontFamily: "'IBM Plex Mono', monospace" }}>
          <div>{rec.lastIp || '—'}</div>
          <div style={{ color: '#475569' }}>Seen: {formatVietnamDateTime(rec.lastSeenAt)}</div>
          {rec.lastLogoutAt && (
            <div style={{ color: '#64748B' }}>Logout: {formatVietnamDateTime(rec.lastLogoutAt)}</div>
          )}
        </div>
      ),
    },
  ]

  const eventColumns: ColumnsType<LoginSessionEvent> = [
    {
      title: 'Thời gian (UTC+7)',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{formatVietnamDateTime(v)}</span>
      ),
    },
    {
      title: 'Sự kiện',
      key: 'eventType',
      width: 175,
      render: (_: unknown, rec) => <SessionEventTag eventType={rec.eventType} result={rec.result} />,
    },
    {
      title: 'Client',
      key: 'clientType',
      width: 110,
      render: (_: unknown, rec) => <ClientTypeTag clientType={rec.clientType} />,
    },
    {
      title: 'Thiết bị / IP',
      key: 'ipAddress',
      width: 160,
      render: (_: unknown, rec) => (
        <div style={{ fontSize: 11.5 }}>
          <div>{rec.deviceName || (rec.clientType === 'WEB' ? 'Web Portal' : '—')}</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#64748B' }}>{rec.ipAddress || '—'}</div>
        </div>
      ),
    },
    {
      title: 'Chi tiết',
      dataIndex: 'details',
      key: 'details',
      render: (v?: string | null) => <span style={{ fontSize: 12, color: '#475569' }}>{v || '—'}</span>,
    },
  ]

  const effectiveLastLogin = sessionDetail?.lastLoginAt ?? detailUser.lastLoginAt
  const effectivePresence = sessionDetail?.presenceStatus ?? detailUser.presenceStatus
  const effectiveSession = sessionDetail?.sessionStatus ?? detailUser.sessionStatus

  const tabItems = [
    {
      key: 'devices',
      label: (
        <Space size={6}>
          <DesktopOutlined />
          <span>Phiên & Thiết bị ({devices.length})</span>
        </Space>
      ),
      children: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Descriptions size="small" bordered column={2} style={{ background: '#FFFFFF' }}>
            <Descriptions.Item label="Username">{detailUser.username}</Descriptions.Item>
            <Descriptions.Item label="Vai trò">
              <Tag color={detailUser.role === 'ADMIN' ? 'red' : detailUser.role === 'AGENT' ? 'purple' : 'blue'}>
                {detailUser.role}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Hiện diện">
              <PresenceTag status={effectivePresence} verified={sessionDetail?.keycloakVerified} />
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái phiên">
              <SessionStatusTag status={effectiveSession} verified={sessionDetail?.keycloakVerified} />
            </Descriptions.Item>
            <Descriptions.Item label={t('userDetail.lastLogin')}>
              {formatLastLoginVietnam(effectiveLastLogin)}
            </Descriptions.Item>
            <Descriptions.Item label="Đăng xuất gần nhất">
              {sessionDetail?.lastLogoutAt ? formatVietnamDateTime(sessionDetail.lastLogoutAt) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Đại lý">
              {detailUser.dealerName ? `${detailUser.dealerName} (${detailUser.dealerCode || ''})` : 'Không thuộc đại lý'}
            </Descriptions.Item>
            <Descriptions.Item label="Hoạt động gần nhất">
              {sessionDetail?.lastSeenAt ? formatVietnamDateTime(sessionDetail.lastSeenAt) : '—'}
            </Descriptions.Item>
          </Descriptions>

          {sessionDetail && sessionDetail.activeSessions.length > 0 && (
            <Card size="small" title={`Phiên Keycloak đang mở (${sessionDetail.activeSessionCount})`}>
              <Table<KeycloakSessionInfo>
                rowKey={r => `${r.sessionId || ''}-${r.startedAt || ''}`}
                size="small"
                pagination={false}
                dataSource={sessionDetail.activeSessions}
                columns={[
                  {
                    title: 'Client',
                    key: 'clientType',
                    render: (_: unknown, r) => <ClientTypeTag clientType={r.clientType} />,
                  },
                  {
                    title: 'IP',
                    dataIndex: 'ipAddress',
                    render: (v?: string | null) => (
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{v || '—'}</span>
                    ),
                  },
                  {
                    title: 'Bắt đầu (UTC+7)',
                    dataIndex: 'startedAt',
                    render: (v?: string | null) => formatVietnamDateTime(v),
                  },
                  {
                    title: 'Truy cập cuối (UTC+7)',
                    dataIndex: 'lastAccessAt',
                    render: (v?: string | null) => formatVietnamDateTime(v),
                  },
                ]}
              />
            </Card>
          )}

          <Table
            rowKey="id"
            size="small"
            loading={loading}
            columns={deviceColumns}
            dataSource={devices}
            locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
            pagination={false}
          />
        </div>
      ),
    },
    {
      key: 'loginEvents',
      label: (
        <Space size={6}>
          <LoginOutlined />
          <span>Lịch sử Đăng nhập ({loginEvents.length})</span>
        </Space>
      ),
      children: (
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          columns={eventColumns}
          dataSource={loginEvents}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          pagination={false}
        />
      ),
    },
    {
      key: 'svg',
      label: (
        <Space size={6}>
          <FileImageOutlined />
          <span>Bản lưu SVG V2</span>
        </Space>
      ),
      children: (
        <SvgAccessHistoryTable
          scope={scope}
          initialUserId={detailUser.id}
          initialUsername={detailUser.username}
          hideFilters
          hideDealerFilter
        />
      ),
    },
    ...(isAdmin
      ? [
          {
            key: 'audit',
            label: (
              <Space size={6}>
                <HistoryOutlined />
                <span>Hoạt động API V2</span>
              </Space>
            ),
            children: (
              <ActivityHistoryTable
                scope={scope}
                initialUserId={detailUser.id}
                initialUsername={detailUser.username}
                hideFilters
                hideDealerFilter
              />
            ),
          },
          {
            key: 'ledger',
            label: (
              <Space size={6}>
                <ScissorOutlined />
                <span>Giao dịch lượt cắt</span>
              </Space>
            ),
            children: (
              <CreditTransactionTable
                scope={scope}
                initialUserId={detailUser.id}
                initialUsername={detailUser.username}
                hideFilters
                hideDealerFilter
              />
            ),
          },
        ]
      : []),
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => setReloadTick(x => x + 1)}>
              {t('retry')}
            </Button>
          }
        />
      )}

      <Row gutter={[10, 10]}>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>{t('userDetail.lastLogin')}</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', marginTop: 4 }}>
              {formatLastLoginVietnam(effectiveLastLogin)}
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>Trạng thái realtime</div>
            <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              <PresenceTag status={effectivePresence} verified={sessionDetail?.keycloakVerified} />
              <SessionStatusTag status={effectiveSession} verified={sessionDetail?.keycloakVerified} />
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>{t('userDetail.savedFilesV2')}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#2563EB', marginTop: 2, fontFamily: "'IBM Plex Mono', monospace" }}>
              {savedFilesTotal !== null ? savedFilesTotal.toLocaleString('vi-VN') : t('noData')}
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>Giao dịch lượt cắt</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#D97706', marginTop: 2, fontFamily: "'IBM Plex Mono', monospace" }}>
              {isAdmin && ledgerTotal !== null ? ledgerTotal.toLocaleString('vi-VN') : t('noData')}
            </div>
          </Card>
        </Col>
      </Row>

      {onOpenFullHistory && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="primary"
            ghost
            icon={<ExportOutlined />}
            onClick={() => onOpenFullHistory(detailUser)}
          >
            {t('userDetail.openFullHistory')}
          </Button>
        </div>
      )}

      <Tabs items={tabItems} size="small" />
    </div>
  )
}

interface UserActivityDrawerProps {
  open: boolean
  scope: ActivityScope | null
  user: User | null
  onClose: () => void
  onOpenFullHistory?: (user: User) => void
}

export const UserActivityDrawer: React.FC<UserActivityDrawerProps> = ({
  open,
  scope,
  user,
  onClose,
  onOpenFullHistory,
}) => {
  const { t } = useTranslation('activityHistory')

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width={920}
      destroyOnClose
      title={
        user
          ? t('userDetail.drawerTitle', { username: user.username })
          : t('title')
      }
      styles={{ body: { background: '#F8FAFC', padding: 16 } }}
    >
      {scope && user && (
        <UserActivityPanel
          scope={scope}
          user={user}
          onOpenFullHistory={onOpenFullHistory}
        />
      )}
    </Drawer>
  )
}
