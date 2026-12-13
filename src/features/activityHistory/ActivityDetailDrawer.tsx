import React, { useEffect, useState } from 'react'
import { Alert, Descriptions, Drawer, Spin, Tag, Typography } from 'antd'
import { LockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ActivityDrawerItem, ActivityScope } from '@/types/activityHistory'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { formatLastLoginVietnam, formatVietnamDateTime } from '@/utils/activityTime'
import {
  ClientTypeTag,
  DeviceLicenseTag,
  PresenceTag,
  SessionEventTag,
  SessionStatusTag,
} from '@/components/common/SessionStatusTags'
import { formatBytes } from '@/utils/formatters'

const { Text } = Typography

interface ActivityDetailDrawerProps {
  open: boolean
  item: ActivityDrawerItem | null
  scope: ActivityScope
  onClose: () => void
}

export const ActivityDetailDrawer: React.FC<ActivityDetailDrawerProps> = ({
  open,
  item,
  scope,
  onClose,
}) => {
  const { t } = useTranslation('activityHistory')
  const [svgBlobUrl, setSvgBlobUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const userFileV2Id = item?.kind === 'USER_FILE_V2' ? item.data.id : null
  const canLoadV2Preview = scope.role === 'ADMIN' && userFileV2Id !== null && open

  useEffect(() => {
    if (!canLoadV2Preview || userFileV2Id === null) {
      setSvgBlobUrl(null)
      setPreviewError(null)
      return
    }
    const controller = new AbortController()
    let objectUrl: string | null = null
    setLoadingPreview(true)
    setPreviewError(null)

    activityHistoryService
      .getAdminUserFilePreviewBlobUrl(scope, userFileV2Id, controller.signal)
      .then(url => {
        objectUrl = url
        setSvgBlobUrl(url)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setPreviewError('Không thể tải preview SVG')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingPreview(false)
        }
      })

    return () => {
      controller.abort()
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [canLoadV2Preview, userFileV2Id, scope])

  const renderContent = () => {
    if (!item) return null

    if (item.kind === 'AUDIT_V2') {
      const r = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secActivity')} bordered size="small" column={1}>
            <Descriptions.Item label="Activity ID">#{r.id}</Descriptions.Item>
            <Descriptions.Item label="Hoạt động">
              <Tag color="blue">{r.httpMethod}</Tag>
              <Text style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{r.endpoint}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian (UTC+7)">{formatVietnamDateTime(r.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={r.result === 'SUCCESS' ? 'green' : 'red'}>
                {r.httpStatus} · {r.result}
              </Tag>
            </Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{r.username || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{r.userId ?? 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Vai trò">{r.role || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Đại lý">
              {r.dealerName ? `${r.dealerName} (ID: ${r.dealerId})` : 'Không có dữ liệu'}
            </Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secDevice')} bordered size="small" column={1}>
            <Descriptions.Item label="Client">{r.clientName || r.clientId || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="IP Address">{r.clientIp || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User-Agent">{r.userAgent || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Latency">{r.executionTimeMs} ms</Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secError')} bordered size="small" column={1}>
            <Descriptions.Item label="Error Code">{r.errorCode || 'Không có'}</Descriptions.Item>
            <Descriptions.Item label="Correlation / Request ID">
              <Text copyable style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
                {r.requestId}
              </Text>
            </Descriptions.Item>
          </Descriptions>
        </div>
      )
    }

    if (item.kind === 'CUT_JOB_V2') {
      const r = item.data
      const outcomeUpper = (r.outcome || '').toUpperCase()
      const outcomeColor = outcomeUpper === 'MISALIGNED' ? 'red' : outcomeUpper === 'RECUT' ? 'orange' : 'green'
      const outcomeLabel = outcomeUpper === 'MISALIGNED' ? 'Lệch dao' : outcomeUpper === 'RECUT' ? 'Cắt lại' : 'Hoàn tất'
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secActivity')} bordered size="small" column={1}>
            <Descriptions.Item label="Job ID">#{r.id}</Descriptions.Item>
            <Descriptions.Item label="Thời gian cắt (UTC+7)">{formatVietnamDateTime(r.cutAt)}</Descriptions.Item>
            <Descriptions.Item label="Mẫu xe">{r.vehicleLabel || 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Chi tiết">{r.partLabel || 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Tiêu hao phim">
              {r.filmUsage || (r.filmUsageMeters != null ? `${r.filmUsageMeters} m` : 'Chưa có dữ liệu')}
            </Descriptions.Item>
            <Descriptions.Item label="Thời lượng">{r.duration || 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Kết quả">
              <Tag color={outcomeColor}>{outcomeLabel}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái lượt cắt">
              <Tag color={r.status === 'REFUNDED' ? 'orange' : 'green'}>{r.status || 'SUCCESS'}</Tag>
            </Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Thợ thực hiện">{r.username || 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{r.userId ?? 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Đại lý">{r.dealerName || 'Chưa có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Thiết bị cắt">{r.deviceName || 'Chưa có dữ liệu'}</Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secCredit')} bordered size="small" column={1}>
            <Descriptions.Item label="Số lượt đã trừ">{r.cutsConsumed ?? 1}</Descriptions.Item>
            <Descriptions.Item label="Số dư trước">{r.balanceBefore ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="Số dư sau">{r.balanceAfter ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="Mã thiết kế">
              {r.designId ? `${r.designId}${r.designVersion ? ` (v${r.designVersion})` : ''}` : 'Không có'}
            </Descriptions.Item>
            <Descriptions.Item label="Request ID">{r.requestId || '—'}</Descriptions.Item>
          </Descriptions>
        </div>
      )
    }

    if (item.kind === 'CREDIT_LEDGER') {
      const r = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secActivity')} bordered size="small" column={1}>
            <Descriptions.Item label="Transaction ID">#{r.id}</Descriptions.Item>
            <Descriptions.Item label="Loại giao dịch">
              <Tag color={r.delta > 0 ? 'green' : 'volcano'}>{r.transactionType}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian (UTC+7)">{formatVietnamDateTime(r.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={r.status === 'SUCCESS' ? 'green' : r.status === 'REFUNDED' ? 'orange' : 'red'}>
                {r.status}
              </Tag>
            </Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{r.username || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{r.userId ?? 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Đại lý">{r.dealerName || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Người thực hiện">{r.createdBy || 'Không có dữ liệu'}</Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secCredit')} bordered size="small" column={1}>
            <Descriptions.Item label="Cutting Job ID">{r.cutJobId ? `#${r.cutJobId}` : 'Không có'}</Descriptions.Item>
            <Descriptions.Item label="Số dư trước">{r.balanceBefore}</Descriptions.Item>
            <Descriptions.Item label="Biến động">
              <strong style={{ color: r.delta > 0 ? '#16A34A' : '#DC2626' }}>
                {r.delta > 0 ? `+${r.delta}` : r.delta}
              </strong>
            </Descriptions.Item>
            <Descriptions.Item label="Số dư sau">{r.balanceAfter}</Descriptions.Item>
            <Descriptions.Item label="Ghi chú">{r.notes || '—'}</Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secDevice')} bordered size="small" column={1}>
            <Descriptions.Item label="IP Address">{r.ipAddress || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Correlation / Request ID">{r.requestId || '—'}</Descriptions.Item>
          </Descriptions>
        </div>
      )
    }

    if (item.kind === 'SHARE_ACTIVITY') {
      const r = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secActivity')} bordered size="small" column={1}>
            <Descriptions.Item label="Activity ID">#{r.id}</Descriptions.Item>
            <Descriptions.Item label="Hoạt động">{r.actionDisplay || r.action}</Descriptions.Item>
            <Descriptions.Item label="Thời gian (UTC+7)">{formatVietnamDateTime(r.timestamp)}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={r.result === 'SUCCESS' ? 'green' : 'red'}>{r.result}</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{r.actorUsername || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Vai trò">{r.actorRole || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Đại lý">{r.dealerName || 'Không có dữ liệu'}</Descriptions.Item>
          </Descriptions>
          <Descriptions title={t('drawer.secSvg')} bordered size="small" column={1}>
            <Descriptions.Item label="Tên file SVG">{r.fileName || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="File ID">{r.fileId ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="Share ID">{r.shareId}</Descriptions.Item>
          </Descriptions>
          <Descriptions title={t('drawer.secDevice')} bordered size="small" column={1}>
            <Descriptions.Item label="IP Address">{r.clientIp || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Request ID">{r.requestId || '—'}</Descriptions.Item>
          </Descriptions>
        </div>
      )
    }

    if (item.kind === 'USER_FILE_V2') {
      const r = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secSvg')} bordered size="small" column={1}>
            <Descriptions.Item label="File ID">#{r.id}</Descriptions.Item>
            <Descriptions.Item label="Tên file SVG">{r.fileName}</Descriptions.Item>
            <Descriptions.Item label="Tên file gốc">{r.originalFileName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Danh mục">{r.category?.name || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Dung lượng">{formatBytes(r.fileSize)}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={r.status === 'ACTIVE' ? 'green' : 'default'}>{r.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian tạo (UTC+7)">{formatVietnamDateTime(r.createdAt)}</Descriptions.Item>
          </Descriptions>

          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{r.createdBy?.username || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{r.createdBy?.id ?? '—'}</Descriptions.Item>
            {scope.role === 'ADMIN' && (
              <Descriptions.Item label="Đại lý">{r.dealer?.name || 'Không có dữ liệu'}</Descriptions.Item>
            )}
          </Descriptions>

          {scope.role === 'ADMIN' && (
            <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 12, background: '#F8FAFC' }}>
              <div style={{ fontWeight: 600, marginBottom: 8, color: '#111827', fontSize: 13 }}>
                Xem trước SVG an toàn (Blob Image)
              </div>
              {loadingPreview ? (
                <div style={{ textAlign: 'center', padding: 24 }}>
                  <Spin />
                </div>
              ) : previewError ? (
                <Alert type="warning" message={previewError} showIcon />
              ) : svgBlobUrl ? (
                <img
                  src={svgBlobUrl}
                  alt={r.fileName}
                  style={{
                    width: '100%',
                    maxHeight: 260,
                    objectFit: 'contain',
                    background: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: 6,
                  }}
                />
              ) : null}
            </div>
          )}
        </div>
      )
    }

    if (item.kind === 'SESSION_EVENT') {
      const ev = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secActivity')} bordered size="small" column={1}>
            <Descriptions.Item label="Event ID">#{ev.id}</Descriptions.Item>
            <Descriptions.Item label="Sự kiện">
              <SessionEventTag eventType={ev.eventType} result={ev.result} />
            </Descriptions.Item>
            <Descriptions.Item label="Kết quả">
              <Tag color={ev.result === 'SUCCESS' ? 'success' : 'error'}>{ev.result}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Thời gian (UTC+7)">{formatVietnamDateTime(ev.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Chi tiết">{ev.details || '—'}</Descriptions.Item>
            {ev.errorCode && <Descriptions.Item label="Mã lỗi">{ev.errorCode}</Descriptions.Item>}
          </Descriptions>
          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{ev.username || '—'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{ev.userId ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="Vai trò">{ev.role || '—'}</Descriptions.Item>
            {scope.role === 'ADMIN' && (
              <Descriptions.Item label="Đại lý">{ev.dealerName || '—'}</Descriptions.Item>
            )}
          </Descriptions>
          <Descriptions title={t('drawer.secDevice')} bordered size="small" column={1}>
            <Descriptions.Item label="Client">
              <ClientTypeTag clientType={ev.clientType} />
              {ev.clientVersion && <span style={{ marginLeft: 8 }}>{ev.clientVersion}</span>}
            </Descriptions.Item>
            <Descriptions.Item label="Tên máy">{ev.deviceName || '—'}</Descriptions.Item>
            <Descriptions.Item label="Device ID">{ev.deviceId || '—'}</Descriptions.Item>
            <Descriptions.Item label="Session ID (Keycloak)">{ev.sessionId || '—'}</Descriptions.Item>
            <Descriptions.Item label="IP Address">{ev.ipAddress || '—'}</Descriptions.Item>
          </Descriptions>
        </div>
      )
    }

    if (item.kind === 'DEVICE_ACTIVITY') {
      const d = item.data
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Descriptions title={t('drawer.secDevice')} bordered size="small" column={1}>
            <Descriptions.Item label="Device Reg ID">#{d.deviceRegId}</Descriptions.Item>
            <Descriptions.Item label="Tên máy">{d.deviceName || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Client">
              <ClientTypeTag clientType={d.clientType || 'CUTTING_APP'} />
              {d.clientVersion && <span style={{ marginLeft: 8 }}>{d.clientVersion}</span>}
            </Descriptions.Item>
            <Descriptions.Item label="Hệ điều hành">{d.platform || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="IP gần nhất">{d.lastIp || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="Hiện diện">
              <PresenceTag status={d.presenceStatus} verified={d.sessionVerified} />
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái phiên">
              <SessionStatusTag status={d.sessionStatus} verified={d.sessionVerified} />
            </Descriptions.Item>
            <Descriptions.Item label="Cấp phép thiết bị">
              <DeviceLicenseTag status={d.deviceStatus || d.status} />
            </Descriptions.Item>
            <Descriptions.Item label="Đăng nhập gần nhất (UTC+7)">
              {formatLastLoginVietnam(d.lastLoginAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Đăng xuất gần nhất (UTC+7)">
              {d.lastLogoutAt ? formatVietnamDateTime(d.lastLogoutAt) : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Đăng ký lúc (UTC+7)">{formatVietnamDateTime(d.firstSeenAt)}</Descriptions.Item>
            <Descriptions.Item label="Hoạt động gần nhất (UTC+7)">{formatVietnamDateTime(d.lastSeenAt)}</Descriptions.Item>
          </Descriptions>
          <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
            <Descriptions.Item label="Username">{d.username || 'Không có dữ liệu'}</Descriptions.Item>
            <Descriptions.Item label="User ID">{d.userId ?? '—'}</Descriptions.Item>
            <Descriptions.Item label="Họ tên">{d.fullName || '—'}</Descriptions.Item>
            {scope.role === 'ADMIN' && (
              <Descriptions.Item label="Đại lý">{d.dealerName || 'Không có dữ liệu'}</Descriptions.Item>
            )}
          </Descriptions>
        </div>
      )
    }

    const u = item.data
    return (
      <Descriptions title={t('drawer.secUser')} bordered size="small" column={1}>
        <Descriptions.Item label="User ID">#{u.id}</Descriptions.Item>
        <Descriptions.Item label="Username">{u.username}</Descriptions.Item>
        <Descriptions.Item label="Họ tên">{u.fullName || '—'}</Descriptions.Item>
        <Descriptions.Item label="Email">{u.email}</Descriptions.Item>
        <Descriptions.Item label="Hiện diện">
          <PresenceTag status={u.presenceStatus} verified={u.sessionVerified} />
        </Descriptions.Item>
        <Descriptions.Item label="Trạng thái phiên">
          <SessionStatusTag status={u.sessionStatus} verified={u.sessionVerified} />
        </Descriptions.Item>
        <Descriptions.Item label="Đăng nhập gần nhất (UTC+7)">
          {formatLastLoginVietnam(u.lastLoginAt)}
        </Descriptions.Item>
        <Descriptions.Item label="Đăng xuất gần nhất (UTC+7)">
          {u.lastLogoutAt ? formatVietnamDateTime(u.lastLogoutAt) : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="Hoạt động gần nhất (UTC+7)">
          {u.lastSeenAt ? formatVietnamDateTime(u.lastSeenAt) : '—'}
        </Descriptions.Item>
        {scope.role === 'ADMIN' && (
          <Descriptions.Item label="Đại lý">{u.dealerName || 'Không có dữ liệu'}</Descriptions.Item>
        )}
      </Descriptions>
    )
  }

  return (
    <Drawer
      title={t('drawer.title')}
      open={open}
      onClose={onClose}
      width={620}
      styles={{ body: { background: '#FFFFFF' } }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {renderContent()}
        <div
          style={{
            padding: '10px 12px',
            background: '#F8FAFC',
            border: '1px solid #E5E7EB',
            borderRadius: 6,
            color: '#475569',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <LockOutlined style={{ color: '#2563EB' }} />
          <span>{t('drawer.securityFooter')}</span>
        </div>
      </div>
    </Drawer>
  )
}
