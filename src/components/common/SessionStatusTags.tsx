import React from 'react'
import { Tag, Tooltip } from 'antd'
import type { DeviceStatus, PresenceStatus, SessionStatus } from '@/types/auth'

const UNKNOWN_TOOLTIP = 'Chưa xác minh được trạng thái phiên qua Keycloak'

export const PresenceTag: React.FC<{ status?: PresenceStatus | string | null; verified?: boolean | null }> = ({
  status,
  verified,
}) => {
  if (status === 'ONLINE') {
    return (
      <Tag color="success" style={{ marginInlineEnd: 0 }}>
        <span
          style={{
            display: 'inline-block',
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#16A34A',
            marginRight: 5,
            verticalAlign: 'middle',
          }}
        />
        Online
      </Tag>
    )
  }
  if (status === 'OFFLINE') {
    return (
      <Tag color="default" style={{ marginInlineEnd: 0 }}>
        Offline
      </Tag>
    )
  }
  return (
    <Tooltip title={verified === false ? UNKNOWN_TOOLTIP : 'Chưa có dữ liệu hiện diện'}>
      <Tag color="default" style={{ marginInlineEnd: 0, color: '#64748B' }}>
        Chưa xác minh
      </Tag>
    </Tooltip>
  )
}

export const SessionStatusTag: React.FC<{ status?: SessionStatus | string | null; verified?: boolean | null }> = ({
  status,
  verified,
}) => {
  switch (status) {
    case 'AUTHENTICATED':
      return (
        <Tag color="processing" style={{ marginInlineEnd: 0 }}>
          Phiên còn hiệu lực
        </Tag>
      )
    case 'LOGGED_OUT':
      return (
        <Tag color="default" style={{ marginInlineEnd: 0 }}>
          Đã đăng xuất
        </Tag>
      )
    case 'EXPIRED':
      return (
        <Tag color="warning" style={{ marginInlineEnd: 0 }}>
          Hết hạn
        </Tag>
      )
    case 'REVOKED':
      return (
        <Tag color="error" style={{ marginInlineEnd: 0 }}>
          Đã thu hồi
        </Tag>
      )
    default:
      return (
        <Tooltip title={verified === false ? UNKNOWN_TOOLTIP : 'Chưa xác minh trạng thái phiên'}>
          <Tag color="default" style={{ marginInlineEnd: 0, color: '#64748B' }}>
            Chưa xác minh
          </Tag>
        </Tooltip>
      )
  }
}

export const DeviceLicenseTag: React.FC<{ status?: DeviceStatus | string | null }> = ({ status }) => {
  if (status === 'REVOKED') {
    return (
      <Tag color="error" style={{ marginInlineEnd: 0 }}>
        Thiết bị bị thu hồi
      </Tag>
    )
  }
  if (status === 'ACTIVE') {
    return (
      <Tag color="green" style={{ marginInlineEnd: 0 }}>
        Được cấp phép
      </Tag>
    )
  }
  return <Tag color="default">—</Tag>
}

export const ClientTypeTag: React.FC<{ clientType?: string | null }> = ({ clientType }) => {
  if (clientType === 'CUTTING_APP') {
    return (
      <Tag color="purple" style={{ marginInlineEnd: 0 }}>
        App cắt
      </Tag>
    )
  }
  if (clientType === 'WEB') {
    return (
      <Tag color="blue" style={{ marginInlineEnd: 0 }}>
        Web Portal
      </Tag>
    )
  }
  return clientType ? <Tag>{clientType}</Tag> : <span>—</span>
}

export const SessionEventTag: React.FC<{ eventType?: string | null; result?: string | null }> = ({
  eventType,
  result,
}) => {
  const isFail = result === 'FAIL'
  const labelMap: Record<string, string> = {
    LOGIN_SUCCESS: 'Đăng nhập thành công',
    LOGIN_FAILED: 'Đăng nhập thất bại',
    LOGIN_BLOCKED_EXPIRED: 'Bị chặn (Hết hạn)',
    LOGIN_BLOCKED_ROLE: 'Bị chặn (Sai quyền Web)',
    LOGIN_BLOCKED_DEVICE_LIMIT: 'Bị chặn (Quá giới hạn máy)',
    LOGOUT: 'Đăng xuất',
    TOKEN_REFRESH: 'Gia hạn phiên',
    DEVICE_REGISTERED: 'Đăng ký thiết bị',
    DEVICE_REVOKED: 'Thu hồi thiết bị',
    SESSION_REVOKED: 'Thu hồi phiên',
    SESSION_EXPIRED: 'Phiên hết hạn',
  }
  const color =
    eventType === 'LOGIN_SUCCESS' || eventType === 'DEVICE_REGISTERED'
      ? 'success'
      : eventType === 'LOGOUT'
        ? 'default'
        : eventType === 'DEVICE_REVOKED' || eventType === 'SESSION_REVOKED'
          ? 'warning'
          : isFail
            ? 'error'
            : 'processing'
  return <Tag color={color}>{labelMap[eventType || ''] || eventType || '—'}</Tag>
}
