import React, { useCallback, useEffect, useState } from 'react'
import { Button, Input, Modal, Popconfirm, Skeleton, message } from 'antd'
import axios from 'axios'
import dayjs from 'dayjs'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { authService } from '@/services/auth/authService'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { useAuthStore } from '@/stores/authStore'
import { UserSessionDetailV2 } from '@/types/activityHistory'
import { SystemDevice } from '@/types/device'
import { User } from '@/types/user'
import { extractApiError } from '@/utils/error'
import { PASSWORD_REGEX, trimPassword } from '@/utils/passwordRules'

function getInitials(name?: string | null, username?: string): string {
  const src = (name || username || 'DL').trim()
  const parts = src.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return src.slice(0, 2).toUpperCase()
}

export const DealerProfilePage: React.FC = () => {
  const { fetchCurrentUser, updateUserSummary } = useAuthStore()

  const [profile, setProfile] = useState<User | null>(null)
  const [sessionDetail, setSessionDetail] = useState<UserSessionDetailV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [revokingId, setRevokingId] = useState<number | null>(null)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [defaultUnit, setDefaultUnit] = useState('mm')

  const [pwdModalOpen, setPwdModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwdError, setPwdError] = useState<string | null>(null)
  const [changingPwd, setChangingPwd] = useState(false)

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    try {
      const [me, sess] = await Promise.all([
        authService.getCurrentUser(),
        dealerPortalService.getMySessionDetail(signal),
      ])
      setProfile(me)
      setFullName(me.fullName || '')
      setPhone(me.phone || '')
      setDefaultUnit(me.defaultUnit || 'mm')
      setSessionDetail(sess)
    } catch (err) {
      if (axios.isCancel(err)) return
      message.error(extractApiError(err, 'Không thể tải thông tin cá nhân').message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await authService.updateProfile({
        fullName: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        defaultUnit: defaultUnit.trim() || 'mm',
      })
      setProfile(updated)
      updateUserSummary({ fullName: updated.fullName })
      await fetchCurrentUser()
      message.success('Đã lưu thông tin cá nhân')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể lưu thông tin cá nhân').message)
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async () => {
    setPwdError(null)
    const cur = trimPassword(currentPassword)
    const next = trimPassword(newPassword)
    const conf = trimPassword(confirmPassword)
    if (!cur) {
      setPwdError('Vui lòng nhập mật khẩu hiện tại')
      return
    }
    if (next.length < 8 || !PASSWORD_REGEX.test(next)) {
      setPwdError('Mật khẩu mới phải từ 8 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt')
      return
    }
    if (next !== conf) {
      setPwdError('Mật khẩu xác nhận không khớp')
      return
    }
    setChangingPwd(true)
    try {
      await authService.changePassword({
        currentPassword: cur,
        newPassword: next,
        confirmPassword: conf,
      })
      message.success('Đổi mật khẩu thành công')
      setPwdModalOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPwdError(extractApiError(err, 'Không thể đổi mật khẩu').message)
    } finally {
      setChangingPwd(false)
    }
  }

  const handleRevokeDevice = async (dev: SystemDevice) => {
    setRevokingId(dev.deviceRegId)
    try {
      await dealerPortalService.revokeMyDevice(dev.deviceRegId)
      message.success(`Đã thu hồi thiết bị ${dev.deviceName || 'đã chọn'}`)
      const sess = await dealerPortalService.getMySessionDetail()
      setSessionDetail(sess)
    } catch (err) {
      message.error(extractApiError(err, 'Không thể thu hồi thiết bị').message)
    } finally {
      setRevokingId(null)
    }
  }

  const displayName = profile?.fullName || profile?.username || 'Đại lý'
  const devices = sessionDetail?.devices || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader title="Thông tin cá nhân" subtitle="Hồ sơ và thiết bị đang đăng nhập" />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {loading && !profile ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : profile ? (
          <div className="pcut-dp-split-side">
            {/* Profile Form Card */}
            <form
              onSubmit={handleSaveProfile}
              style={{
                padding: 18,
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    background: '#35342F',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    font: "500 18px 'IBM Plex Sans', sans-serif",
                    color: '#FFFFFF',
                    flex: 'none',
                  }}
                >
                  {getInitials(profile.fullName, profile.username)}
                </span>
                <div>
                  <div style={{ font: "600 15px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                    {displayName}
                  </div>
                  <div style={{ marginTop: 3, font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                    Quản lý đại lý · {profile.dealerName || 'Chưa liên kết đại lý'}
                  </div>
                </div>
              </div>

              <div className="pcut-dp-grid-2" style={{ marginTop: 18 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Tên đăng nhập
                  </span>
                  <input
                    value={profile.username}
                    readOnly
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #E4E3DE',
                      borderRadius: 4,
                      background: '#F1F0EC',
                      outline: 'none',
                      font: "400 12.5px 'IBM Plex Mono', monospace",
                      color: '#6E6D68',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Họ và tên
                  </span>
                  <input
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Nhập họ và tên"
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #D8D7D2',
                      borderRadius: 4,
                      background: '#FFFFFF',
                      outline: 'none',
                      font: "400 12.5px 'IBM Plex Sans', sans-serif",
                      color: '#1B1B19',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Số điện thoại
                  </span>
                  <input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Ví dụ: 0908 214 776"
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #D8D7D2',
                      borderRadius: 4,
                      background: '#FFFFFF',
                      outline: 'none',
                      font: "400 12.5px 'IBM Plex Sans', sans-serif",
                      color: '#1B1B19',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Email
                  </span>
                  <input
                    value={profile.email || ''}
                    readOnly
                    style={{
                      padding: '8px 10px',
                      border: '1px solid #E4E3DE',
                      borderRadius: 4,
                      background: '#F1F0EC',
                      outline: 'none',
                      font: "400 12.5px 'IBM Plex Sans', sans-serif",
                      color: '#6E6D68',
                    }}
                  />
                </label>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Đơn vị đo mặc định
                  </span>
                  <div style={{ position: 'relative' }}>
                    <select
                      value={defaultUnit}
                      onChange={e => setDefaultUnit(e.target.value)}
                      style={{
                        width: '100%',
                        height: 35,
                        padding: '0 28px 0 10px',
                        border: '1px solid #D8D7D2',
                        borderRadius: 4,
                        background: '#FFFFFF',
                        outline: 'none',
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        font: "400 12.5px 'IBM Plex Sans', sans-serif",
                        color: '#1B1B19',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="mm">mm (Milimét)</option>
                      <option value="cm">cm (Centimét)</option>
                      <option value="inch">inch (Inch)</option>
                    </select>
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        pointerEvents: 'none',
                      }}
                    >
                      <path d="M6 9.5 12 15.5 18 9.5" />
                    </svg>
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 18,
                  paddingTop: 14,
                  borderTop: '1px solid #EFEEEA',
                  display: 'flex',
                  gap: 8,
                }}
              >
                <button type="submit" className="pcut-dp-btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </button>
                <button
                  type="button"
                  className="pcut-dp-btn-secondary"
                  onClick={() => {
                    setPwdError(null)
                    setPwdModalOpen(true)
                  }}
                >
                  Đổi mật khẩu
                </button>
              </div>
            </form>

            {/* Right Card: Logged-in Devices */}
            <div
              style={{
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '14px 16px 10px',
                  font: "600 12.5px 'IBM Plex Sans', sans-serif",
                  color: '#1B1B19',
                }}
              >
                Thiết bị đang đăng nhập
              </div>

              {devices.length === 0 ? (
                <div
                  style={{
                    padding: '14px 16px',
                    borderTop: '1px solid #EFEEEA',
                    font: "400 12px 'IBM Plex Sans', sans-serif",
                    color: '#8A8983',
                  }}
                >
                  Chưa có thiết bị nào được đăng ký cho tài khoản này.
                </div>
              ) : (
                devices.map(d => {
                  const isActiveDevice = d.status === 'ACTIVE'
                  const isOnline = d.presenceStatus === 'ONLINE'
                  const dotColor = !isActiveDevice
                    ? '#C2452D'
                    : isOnline
                      ? '#2E7D5B'
                      : '#8A8983'
                  const statusLabel = !isActiveDevice
                    ? 'đã thu hồi'
                    : isOnline
                      ? 'đang hoạt động'
                      : d.sessionStatus === 'AUTHENTICATED'
                        ? 'phiên còn hiệu lực'
                        : 'ngoại tuyến'

                  return (
                    <div
                      key={d.deviceRegId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '11px 16px',
                        borderTop: '1px solid #EFEEEA',
                      }}
                    >
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          flex: 'none',
                          borderRadius: '50%',
                          background: dotColor,
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ font: "500 12px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                          {d.deviceName || 'Thiết bị'}
                          {d.platform ? ` — ${d.platform}` : ''}
                        </div>
                        <div
                          style={{
                            marginTop: 2,
                            font: "400 11px 'IBM Plex Mono', monospace",
                            color: '#8A8983',
                          }}
                        >
                          {d.lastIp || '—'} ·{' '}
                          {d.lastSeenAt ? dayjs(d.lastSeenAt).format('DD/MM/YYYY HH:mm') : '—'} · {statusLabel}
                        </div>
                      </div>
                      {isActiveDevice && (
                        <Popconfirm
                          title="Thu hồi thiết bị này?"
                          okText="Thu hồi"
                          cancelText="Huỷ"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleRevokeDevice(d)}
                        >
                          <Button
                            size="small"
                            loading={revokingId === d.deviceRegId}
                            style={{
                              borderRadius: 4,
                              borderColor: '#D8D7D2',
                              fontSize: 11,
                              fontWeight: 500,
                            }}
                          >
                            Thu hồi
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  )
                })
              )}

              <div
                style={{
                  padding: '12px 16px',
                  borderTop: '1px solid #EFEEEA',
                  font: "400 11px/1.6 'IBM Plex Sans', sans-serif",
                  color: '#8A8983',
                }}
              >
                Chính sách hệ thống: tối đa {profile.effectiveMaxDevices ?? profile.maxDevices ?? 1} thiết bị cho
                tài khoản của bạn.
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <Modal
        open={pwdModalOpen}
        title="Đổi mật khẩu tài khoản"
        onCancel={() => setPwdModalOpen(false)}
        onOk={handleChangePassword}
        okText="Cập nhật mật khẩu"
        cancelText="Huỷ"
        confirmLoading={changingPwd}
        okButtonProps={{ style: { background: '#7C3AED', borderColor: '#7C3AED' } }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6 }}>
          {pwdError && (
            <div style={{ padding: '8px 10px', background: '#FAE7E3', color: '#A93823', borderRadius: 4, fontSize: 12 }}>
              {pwdError}
            </div>
          )}
          <div>
            <div style={{ fontSize: 12, color: '#6E6D68', marginBottom: 4 }}>Mật khẩu hiện tại</div>
            <Input.Password value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#6E6D68', marginBottom: 4 }}>Mật khẩu mới</div>
            <Input.Password value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#6E6D68', marginBottom: 4 }}>Xác nhận mật khẩu mới</div>
            <Input.Password value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  )
}
