import React, { useCallback, useEffect, useState } from 'react'
import { Button, Drawer, Empty, Input, Modal, Pagination, Popconfirm, Select, Skeleton, Tooltip, message } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  KeyOutlined,
  LaptopOutlined,
  LockOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnlockOutlined,
} from '@ant-design/icons'
import axios from 'axios'
import dayjs from 'dayjs'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { userService } from '@/services/users/userService'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { User } from '@/types/user'
import { SystemDevice } from '@/types/device'
import { DealerWorkerStatusFilter, DealerWorkerSummaryV2 } from '@/types/dealerPortal'
import { useAuthStore } from '@/stores/authStore'
import { extractApiError } from '@/utils/error'
import { UserModal } from '@/features/users/UserModal'
import { ResetPasswordModal } from '@/features/users/ResetPasswordModal'
import { UserDevicesPanel } from '@/features/users/UserDevicesPanel'
import { DeviceLicenseTag, PresenceTag, SessionStatusTag } from '@/components/common/SessionStatusTags'

function getInitials(name?: string | null, username?: string): string {
  const src = (name || username || 'U').trim()
  const parts = src.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return src.slice(0, 2).toUpperCase()
}

function getStatusPill(user: User): { label: string; bg: string; color: string } {
  if (!user.enabled) {
    return { label: 'Đã khoá', bg: '#FAE7E3', color: '#A93823' }
  }
  if (user.expired) {
    return { label: 'Hết hạn', bg: '#FBF0DF', color: '#8A5A12' }
  }
  return { label: 'Hoạt động', bg: '#E6F1EB', color: '#2E7D5B' }
}

export const DealerWorkersPage: React.FC = () => {
  const { user: currentUser } = useAuthStore()

  const [users, setUsers] = useState<User[]>([])
  const [summary, setSummary] = useState<DealerWorkerSummaryV2 | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [size] = useState(20)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notLinkedError, setNotLinkedError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<DealerWorkerStatusFilter>('ALL')

  const [userModalOpen, setUserModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [devicesTarget, setDevicesTarget] = useState<User | null>(null)

  const [sessionDrawerOpen, setSessionDrawerOpen] = useState(false)
  const [activeDevices, setActiveDevices] = useState<SystemDevice[]>([])
  const [devicesLoading, setDevicesLoading] = useState(false)
  const [revokingDeviceId, setRevokingDeviceId] = useState<number | null>(null)

  const notLinked = !currentUser?.dealerId || Boolean(notLinkedError)

  const loadData = useCallback(async (signal?: AbortSignal) => {
    if (!currentUser?.dealerId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    setNotLinkedError(null)
    try {
      const res = await dealerPortalService.getWorkers(
        {
          search: search || undefined,
          status: statusFilter,
          page,
          size,
          sortBy: 'createdAt',
          sortDirection: 'DESC',
        },
        signal
      )
      setSummary(res.summary)
      setUsers(res.workers?.content || [])
      setTotal(res.workers?.totalElements || 0)
    } catch (err) {
      if (axios.isCancel(err)) return
      const apiErr = extractApiError(err, 'Không thể tải danh sách thợ của xưởng')
      if (apiErr.code === 'DEALER_NOT_LINKED') {
        setNotLinkedError(apiErr.message)
      } else {
        setError(apiErr.message)
      }
    } finally {
      setLoading(false)
    }
  }, [currentUser?.dealerId, search, statusFilter, page, size])

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData])

  const loadActiveSessions = useCallback(async () => {
    if (!currentUser?.dealerId) return
    setDevicesLoading(true)
    try {
      const res = await dealerPortalService.getWorkshopDevices({
        status: 'ACTIVE',
        page: 0,
        size: 100,
      })
      setActiveDevices(res.content || [])
    } catch (err) {
      if (axios.isCancel(err)) return
      message.error(extractApiError(err, 'Không thể tải danh sách phiên & thiết bị').message)
    } finally {
      setDevicesLoading(false)
    }
  }, [currentUser?.dealerId])

  const handleOpenSessionDrawer = () => {
    setSessionDrawerOpen(true)
    loadActiveSessions()
  }

  const handleRevokeSessionDevice = async (dev: SystemDevice) => {
    setRevokingDeviceId(dev.deviceRegId)
    try {
      await userService.revokeUserDevice(dev.userId, dev.deviceRegId)
      message.success(`Đã thu hồi thiết bị ${dev.deviceName || 'máy trạm'} của ${dev.username}`)
      await Promise.all([loadActiveSessions(), loadData()])
    } catch (err) {
      message.error(extractApiError(err, 'Không thể thu hồi thiết bị').message)
    } finally {
      setRevokingDeviceId(null)
    }
  }

  const handleToggleEnabled = async (u: User) => {
    try {
      await userService.updateUserStatus(u.id, { enabled: !u.enabled })
      message.success(!u.enabled ? `Đã mở khoá tài khoản ${u.username}` : `Đã khoá tài khoản ${u.username}`)
      await loadData()
      window.dispatchEvent(new CustomEvent('dealer:refresh-package'))
    } catch (err) {
      message.error(extractApiError(err, 'Không thể cập nhật trạng thái tài khoản').message)
    }
  }

  const handleDeleteUser = async (u: User) => {
    try {
      await userService.deleteUser(u.id)
      message.success(`Đã xoá tài khoản ${u.username}`)
      await loadData()
      window.dispatchEvent(new CustomEvent('dealer:refresh-package'))
    } catch (err) {
      message.error(extractApiError(err, 'Không thể xoá tài khoản').message)
    }
  }

  const usedSeats = summary?.usedSeats ?? 0
  const maxSeats = summary?.maxSeats ?? 0
  const totalWorkersCount = summary?.totalWorkers ?? 0
  const hasActiveFilter = Boolean(search) || statusFilter !== 'ALL'

  const handleSelectStatusFilter = (nextStatus: DealerWorkerStatusFilter) => {
    setStatusFilter(nextStatus)
    setPage(0)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader
        title="Thợ của xưởng"
        subtitle="Bạn tự tạo và khoá tài khoản trong phạm vi đại lý mình"
      />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={notLinkedError} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Summary Cards (chỉ tính tài khoản USER thuộc đại lý) */}
            <div className="pcut-dp-kpi-4">
              <button
                type="button"
                onClick={() => handleSelectStatusFilter('ALL')}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  background: '#FBFBFA',
                  border: statusFilter === 'ALL' ? '1px solid #6C3BD6' : '1px solid #E4E3DE',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Tổng số thợ
                </div>
                <div style={{ marginTop: 6, font: "500 22px 'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                  {summary ? totalWorkersCount.toLocaleString('vi-VN') : '—'}
                </div>
                <div style={{ marginTop: 3, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Đang dùng{' '}
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#35342F' }}>
                    {summary ? `${usedSeats} / ${maxSeats}` : '...'}
                  </span>{' '}
                  ghế license
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectStatusFilter('ACTIVE')}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  background: '#FBFBFA',
                  border: statusFilter === 'ACTIVE' ? '1px solid #2E7D5B' : '1px solid #E4E3DE',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Thợ đang hoạt động
                </div>
                <div style={{ marginTop: 6, font: "500 22px 'IBM Plex Mono', monospace", color: '#2E7D5B' }}>
                  {summary ? summary.activeWorkers.toLocaleString('vi-VN') : '—'}
                </div>
                <div style={{ marginTop: 3, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Tài khoản hợp lệ & đang mở
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectStatusFilter('EXPIRING_SOON')}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  background: '#FBFBFA',
                  border: statusFilter === 'EXPIRING_SOON' ? '1px solid #8A5A12' : '1px solid #E4E3DE',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Sắp hết hạn
                </div>
                <div
                  style={{
                    marginTop: 6,
                    font: "500 22px 'IBM Plex Mono', monospace",
                    color: (summary?.expiringSoonWorkers ?? 0) > 0 ? '#8A5A12' : '#1B1B19',
                  }}
                >
                  {summary ? summary.expiringSoonWorkers.toLocaleString('vi-VN') : '—'}
                </div>
                <div style={{ marginTop: 3, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Hết hạn trong 7 ngày tới
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectStatusFilter('EXPIRED')}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  background: '#FBFBFA',
                  border: statusFilter === 'EXPIRED' ? '1px solid #A93823' : '1px solid #E4E3DE',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Hết hạn / Đã khoá
                </div>
                <div
                  style={{
                    marginTop: 6,
                    font: "500 22px 'IBM Plex Mono', monospace",
                    color: (summary?.expiredWorkers ?? 0) > 0 ? '#A93823' : '#1B1B19',
                  }}
                >
                  {summary ? summary.expiredWorkers.toLocaleString('vi-VN') : '—'}
                </div>
                <div style={{ marginTop: 3, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Đã khoá:{' '}
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#35342F' }}>
                    {summary ? summary.lockedWorkers.toLocaleString('vi-VN') : '—'}
                  </span>{' '}
                  tài khoản
                </div>
              </button>
            </div>

            {/* Top Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                Hiển thị{' '}
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#1B1B19', fontWeight: 500 }}>
                  {total.toLocaleString('vi-VN')}
                </span>{' '}
                tài khoản thợ
              </span>

              <Input
                allowClear
                size="small"
                prefix={<SearchOutlined style={{ color: '#A3A29C' }} />}
                placeholder="Tìm tên, username..."
                value={searchInput}
                onChange={e => {
                  const v = e.target.value
                  setSearchInput(v)
                  if (!v) {
                    setSearch('')
                    setPage(0)
                  }
                }}
                onPressEnter={() => {
                  setSearch(searchInput.trim())
                  setPage(0)
                }}
                style={{ width: 200, borderRadius: 5 }}
              />

              <Select
                size="small"
                value={statusFilter}
                onChange={v => {
                  setStatusFilter(v)
                  setPage(0)
                }}
                style={{ width: 150 }}
                options={[
                  { value: 'ALL', label: 'Tất cả trạng thái' },
                  { value: 'ACTIVE', label: 'Hoạt động' },
                  { value: 'EXPIRING_SOON', label: 'Sắp hết hạn' },
                  { value: 'EXPIRED', label: 'Hết hạn' },
                  { value: 'LOCKED', label: 'Đã khoá' },
                ]}
              />

              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="pcut-dp-btn-secondary"
                  onClick={() => loadData()}
                  disabled={loading}
                >
                  <ReloadOutlined spin={loading} />
                </button>
                <button
                  type="button"
                  className="pcut-dp-btn-secondary"
                  onClick={handleOpenSessionDrawer}
                >
                  Thu hồi phiên
                </button>
                <button
                  type="button"
                  className="pcut-dp-btn-primary"
                  onClick={() => {
                    setEditingUser(null)
                    setUserModalOpen(true)
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M12 5v14" />
                    <path d="M5 12h14" />
                  </svg>
                  Thêm thợ
                </button>
              </div>
            </div>

            {error && (
              <div
                style={{
                  padding: '12px 16px',
                  background: '#FAE7E3',
                  border: '1px solid #F2C6BD',
                  borderRadius: 6,
                  color: '#A93823',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{error}</span>
                <Button size="small" onClick={() => loadData()}>
                  Thử lại
                </Button>
              </div>
            )}

            {/* Workers Table Card */}
            <div
              style={{
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
                overflow: 'hidden',
              }}
            >
              <div className="pcut-table-scroll">
                <div style={{ minWidth: 820 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 145px 125px 88px 130px 108px 140px',
                      padding: '9px 16px',
                      background: '#F1F0EC',
                      borderBottom: '1px solid #E4E3DE',
                      font: "600 10.5px 'IBM Plex Sans', sans-serif",
                      letterSpacing: '0.04em',
                      color: '#6E6D68',
                    }}
                  >
                    <span>Họ tên</span>
                    <span>Tài khoản</span>
                    <span>Vai trò</span>
                    <span style={{ textAlign: 'right' }}>Thiết bị</span>
                    <span style={{ textAlign: 'right' }}>Đăng nhập cuối</span>
                    <span style={{ textAlign: 'right' }}>Trạng thái</span>
                    <span style={{ textAlign: 'right' }}>Thao tác</span>
                  </div>

                  {loading && users.length === 0 ? (
                    <div style={{ padding: 20 }}>
                      <Skeleton active paragraph={{ rows: 4 }} />
                    </div>
                  ) : users.length === 0 ? (
                    <div style={{ padding: '28px 16px', textAlign: 'center' }}>
                      {!hasActiveFilter || totalWorkersCount === 0 ? (
                        <Empty description="Xưởng chưa có thợ nào." />
                      ) : (
                        <Empty description="Không tìm thấy thợ phù hợp với bộ lọc.">
                          <Button
                            size="small"
                            onClick={() => {
                              setSearchInput('')
                              setSearch('')
                              setStatusFilter('ALL')
                              setPage(0)
                            }}
                          >
                            Xoá bộ lọc
                          </Button>
                        </Empty>
                      )}
                    </div>
                  ) : (
                    users.map(u => {
                      const pill = getStatusPill(u)
                      const maxDev = u.effectiveMaxDevices ?? u.maxDevices ?? 1
                      const actDev = u.activeDeviceCount
                      const deviceLabel = actDev !== null && actDev !== undefined ? `${actDev}/${maxDev}` : `0/${maxDev}`
                      const lastLoginLabel = u.lastLoginAt
                        ? dayjs(u.lastLoginAt).format('DD/MM HH:mm')
                        : 'Chưa ghi nhận'

                      return (
                        <div
                          key={u.id}
                          className="pcut-dp-row"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 145px 125px 88px 130px 108px 140px',
                            alignItems: 'center',
                            padding: '10px 16px',
                            borderBottom: '1px solid #EFEEEA',
                            font: "400 12px 'IBM Plex Sans', sans-serif",
                            color: '#1B1B19',
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                            <span
                              style={{
                                width: 24,
                                height: 24,
                                flex: 'none',
                                borderRadius: '50%',
                                background: '#EDEBE6',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                font: "500 10px 'IBM Plex Sans', sans-serif",
                                color: '#6E6D68',
                              }}
                            >
                              {getInitials(u.fullName, u.username)}
                            </span>
                            <span
                              style={{
                                fontWeight: 500,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {u.fullName || u.username}
                            </span>
                          </span>

                          <span
                            style={{
                              fontFamily: "'IBM Plex Mono', monospace",
                              color: '#6E6D68',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {u.username}
                          </span>

                          <span style={{ color: '#6E6D68' }}>
                            Thợ cắt
                          </span>

                          <span style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => setDevicesTarget(u)}
                              title="Xem & gỡ thiết bị"
                              style={{
                                border: 0,
                                background: 'transparent',
                                padding: 0,
                                cursor: 'pointer',
                                fontFamily: "'IBM Plex Mono', monospace",
                                fontSize: 12,
                                color: actDev && actDev >= maxDev ? '#C2452D' : '#35342F',
                                textDecoration: 'underline',
                                textDecorationColor: '#D8D7D2',
                              }}
                            >
                              {deviceLabel}
                            </button>
                          </span>

                          <span
                            style={{
                              textAlign: 'right',
                              fontFamily: u.lastLoginAt ? "'IBM Plex Mono', monospace" : "'IBM Plex Sans', sans-serif",
                              fontSize: u.lastLoginAt ? 12 : 11,
                              color: u.lastLoginAt ? '#6E6D68' : '#A3A29C',
                            }}
                          >
                            {lastLoginLabel}
                          </span>

                          <span style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 11,
                                background: pill.bg,
                                font: "500 10.5px 'IBM Plex Sans', sans-serif",
                                color: pill.color,
                              }}
                            >
                              {pill.label}
                            </span>
                          </span>

                          <span style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                            <Tooltip title="Thiết bị & Phiên">
                              <Button
                                size="small"
                                type="text"
                                icon={<LaptopOutlined />}
                                onClick={() => setDevicesTarget(u)}
                              />
                            </Tooltip>
                            <Tooltip title="Chỉnh sửa & Gia hạn">
                              <Button
                                size="small"
                                type="text"
                                icon={<EditOutlined />}
                                onClick={() => {
                                  setEditingUser(u)
                                  setUserModalOpen(true)
                                }}
                              />
                            </Tooltip>
                            <Tooltip title="Cấp lại mật khẩu">
                              <Button
                                size="small"
                                type="text"
                                icon={<KeyOutlined />}
                                onClick={() => {
                                  setResetTarget(u)
                                  setResetModalOpen(true)
                                }}
                              />
                            </Tooltip>
                            <Tooltip title={u.enabled ? 'Khoá tài khoản' : 'Mở khoá tài khoản'}>
                              <Button
                                size="small"
                                type="text"
                                icon={u.enabled ? <LockOutlined /> : <UnlockOutlined />}
                                onClick={() => handleToggleEnabled(u)}
                              />
                            </Tooltip>
                            <Popconfirm
                              title={`Xoá tài khoản ${u.username}?`}
                              description="Số ngày còn lại (nếu chưa phân bổ hết hạn) sẽ được hoàn vào quỹ đại lý."
                              okText="Xoá"
                              cancelText="Huỷ"
                              okButtonProps={{ danger: true }}
                              onConfirm={() => handleDeleteUser(u)}
                            >
                              <Tooltip title="Xoá">
                                <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                              </Tooltip>
                            </Popconfirm>
                          </span>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>

            {total > size && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Pagination
                  current={page + 1}
                  pageSize={size}
                  total={total}
                  onChange={nextPage => setPage(nextPage - 1)}
                  showSizeChanger={false}
                  size="small"
                />
              </div>
            )}

            {/* Info Notice matching Dealer Portal.dc.html */}
            <div
              style={{
                display: 'flex',
                gap: 10,
                padding: '12px 16px',
                background: '#F6F4FD',
                border: '1px solid #DDD2FA',
                borderRadius: 6,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6C3BD6"
                strokeWidth="1.7"
                strokeLinecap="round"
                style={{ flex: 'none', marginTop: 1 }}
              >
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 11v5.5" />
                <path d="M12 7.8v.2" />
              </svg>
              <div
                style={{
                  font: "400 11.5px/1.6 'IBM Plex Sans', sans-serif",
                  color: '#4A3A6B',
                }}
              >
                Bạn tự tạo, khoá và cấp lại mật khẩu cho thợ trong xưởng mình, không cần chờ quản trị hệ
                thống. Mỗi tài khoản chiếm một ghế license.
              </div>
            </div>
          </div>
        )}
      </div>

      <UserModal
        open={userModalOpen}
        user={editingUser}
        onClose={() => {
          setUserModalOpen(false)
          setEditingUser(null)
        }}
        onSuccess={() => {
          loadData()
          window.dispatchEvent(new CustomEvent('dealer:refresh-package'))
        }}
      />

      <ResetPasswordModal
        open={resetModalOpen}
        user={resetTarget}
        onClose={() => {
          setResetModalOpen(false)
          setResetTarget(null)
        }}
      />

      <Modal
        open={Boolean(devicesTarget)}
        title={devicesTarget ? `Thiết bị & Phiên · ${devicesTarget.fullName || devicesTarget.username}` : 'Thiết bị'}
        footer={null}
        width={640}
        onCancel={() => {
          setDevicesTarget(null)
          loadData()
        }}
        destroyOnClose
      >
        {devicesTarget && (
          <UserDevicesPanel
            userId={devicesTarget.id}
            username={devicesTarget.username}
            maxDevices={devicesTarget.effectiveMaxDevices ?? devicesTarget.maxDevices ?? 1}
          />
        )}
      </Modal>

      <Drawer
        open={sessionDrawerOpen}
        title="Thu hồi phiên & Thiết bị trong xưởng"
        width={600}
        onClose={() => setSessionDrawerOpen(false)}
        extra={
          <Button size="small" icon={<ReloadOutlined />} onClick={loadActiveSessions} loading={devicesLoading}>
            Làm mới
          </Button>
        }
      >
        {devicesLoading && activeDevices.length === 0 ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : activeDevices.length === 0 ? (
          <Empty description="Không có thiết bị ACTIVE nào trong xưởng" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activeDevices.map(dev => (
              <div
                key={dev.deviceRegId}
                style={{
                  padding: '12px 14px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 13 }}>{dev.fullName || dev.username}</strong>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: '#6E6D68' }}>
                      @{dev.username}
                    </span>
                    <DeviceLicenseTag status={dev.deviceStatus || dev.status} />
                    <SessionStatusTag status={dev.sessionStatus} />
                    <PresenceTag status={dev.presenceStatus} />
                  </div>
                  <div style={{ marginTop: 4, fontSize: 12, color: '#4A4945' }}>
                    {dev.deviceName || 'Máy cắt'}{dev.platform ? ` · ${dev.platform}` : ''}
                    {dev.lastIp ? ` · ${dev.lastIp}` : ''}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 11, color: '#8A8983', fontFamily: "'IBM Plex Mono', monospace" }}>
                    Hoạt động cuối: {dev.lastSeenAt ? dayjs(dev.lastSeenAt).format('DD/MM/YYYY HH:mm') : '—'}
                  </div>
                </div>
                <Popconfirm
                  title="Thu hồi phiên và gỡ thiết bị này?"
                  description="Máy cắt đang sử dụng thiết bị này sẽ bị đăng xuất ở request kế tiếp."
                  okText="Thu hồi"
                  cancelText="Huỷ"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleRevokeSessionDevice(dev)}
                >
                  <Button size="small" danger loading={revokingDeviceId === dev.deviceRegId}>
                    Thu hồi
                  </Button>
                </Popconfirm>
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  )
}
