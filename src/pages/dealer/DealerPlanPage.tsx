import React, { useCallback, useEffect, useState } from 'react'
import { Button, Skeleton } from 'antd'
import axios from 'axios'
import dayjs from 'dayjs'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { DealerPlanV2 } from '@/types/dealerPortal'
import { extractApiError } from '@/utils/error'

export const DealerPlanPage: React.FC = () => {
  const [data, setData] = useState<DealerPlanV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)

  const loadPlan = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    setNotLinked(false)
    try {
      const res = await dealerPortalService.getPlan(signal)
      setData(res)
    } catch (err) {
      if (axios.isCancel(err)) return
      const apiErr = extractApiError(err, 'Không thể tải thông tin gói cước')
      if (apiErr.code === 'DEALER_NOT_LINKED') {
        setNotLinked(true)
      }
      setError(apiErr.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadPlan(controller.signal)
    return () => controller.abort()
  }, [loadPlan])

  const pkg = data?.accountPackage
  const isPkgExpired = Boolean(pkg?.packageExpired ?? pkg?.expired)
  const isPkgActive = Boolean(
    pkg &&
      (pkg.packageActive ?? pkg.active ?? pkg.packageStatus === 'ACTIVE') &&
      !isPkgExpired
  )
  const statusPill = !pkg
    ? { label: '—', bg: '#F1F0EC', color: '#6E6D68' }
    : isPkgExpired
      ? { label: 'Hết hạn', bg: '#FAE7E3', color: '#A93823' }
      : isPkgActive
        ? { label: 'Hiệu lực', bg: '#E6F1EB', color: '#2E7D5B' }
        : { label: pkg.packageStatus || 'Tạm khoá', bg: '#FBF0DF', color: '#8A5A12' }

  const accPercent =
    pkg && pkg.maxAccounts > 0
      ? Math.min(100, Math.round((pkg.createdAccounts / pkg.maxAccounts) * 100))
      : 0
  const devPercent =
    data && data.maxTotalDevices > 0
      ? Math.min(100, Math.round((data.activatedDevices / data.maxTotalDevices) * 100))
      : 0
  const daysPercent =
    pkg && pkg.totalAllocatedDays > 0
      ? Math.min(100, Math.round((pkg.usedAllocatedDays / pkg.totalAllocatedDays) * 100))
      : 0
  const cutPercent =
    data?.cutQuota && data.cutQuota.allocatedCuts > 0
      ? Math.min(100, Math.round((data.cutQuota.consumedCuts / data.cutQuota.allocatedCuts) * 100))
      : 0

  const perks = pkg
    ? [
        `${pkg.maxAccounts.toLocaleString('vi-VN')} ghế tài khoản cho thợ trong xưởng`,
        `Tổng quỹ ${pkg.totalAllocatedDays.toLocaleString('vi-VN')} ngày phân bổ sử dụng`,
        data?.cutQuota
          ? `Hạn mức ${data.cutQuota.allocatedCuts.toLocaleString('vi-VN')} lượt cắt (còn ${data.cutQuota.remainingCuts.toLocaleString('vi-VN')})`
          : 'Tự tạo, gia hạn và khoá tài khoản thợ',
        'Nhận diện riêng (logo, màu sắc) trên app thợ',
        'Báo cáo sản lượng và lịch sử cắt theo phạm vi xưởng',
      ]
    : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader title="Gói cước của tôi" subtitle="Ghế license, thiết bị và lịch sử phân bổ" />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={error} />
        ) : error && !data ? (
          <div
            style={{
              padding: 16,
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
            <Button size="small" onClick={() => loadPlan()}>
              Thử lại
            </Button>
          </div>
        ) : loading && !data ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : data && pkg ? (
          <div className="pcut-dp-plan-split">
            {/* LEFT COLUMN: Plan Card + Quỹ + Lịch sử */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ font: "600 15px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                    Gói {data.plan}
                  </span>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: 11,
                      background: statusPill.bg,
                      font: "500 10.5px 'IBM Plex Sans', sans-serif",
                      color: statusPill.color,
                    }}
                  >
                    {statusPill.label}
                  </span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      font: "400 11.5px 'IBM Plex Sans', sans-serif",
                      color: '#6E6D68',
                    }}
                  >
                    Hết hạn{' '}
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                      {pkg.packageExpiryDate
                        ? dayjs(pkg.packageExpiryDate).format('DD/MM/YYYY')
                        : data.dueDate || 'Không giới hạn'}
                    </span>
                  </span>
                </div>

                <div className="pcut-dp-grid-3" style={{ marginTop: 18, gap: 16 }}>
                  <div>
                    <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Ghế tài khoản
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        height: 6,
                        borderRadius: 3,
                        background: '#EDEBE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${accPercent}%`,
                          height: 6,
                          borderRadius: 3,
                          background: '#7C3AED',
                        }}
                      />
                    </div>
                    <div style={{ marginTop: 6, font: "500 12px 'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                      {pkg.createdAccounts} / {pkg.maxAccounts}
                    </div>
                  </div>

                  <div>
                    <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Thiết bị đã kích hoạt
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        height: 6,
                        borderRadius: 3,
                        background: '#EDEBE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${devPercent}%`,
                          height: 6,
                          borderRadius: 3,
                          background: '#7C3AED',
                        }}
                      />
                    </div>
                    <div style={{ marginTop: 6, font: "500 12px 'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                      {data.activatedDevices} / {data.maxTotalDevices}
                    </div>
                  </div>

                  <div>
                    <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Quỹ ngày đã dùng
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        height: 6,
                        borderRadius: 3,
                        background: '#EDEBE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${daysPercent}%`,
                          height: 6,
                          borderRadius: 3,
                          background: '#7C3AED',
                        }}
                      />
                    </div>
                    <div style={{ marginTop: 6, font: "500 12px 'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                      {pkg.usedAllocatedDays.toLocaleString('vi-VN')} / {pkg.totalAllocatedDays.toLocaleString('vi-VN')}
                    </div>
                  </div>
                </div>

                {data.cutQuota && (
                  <div
                    style={{
                      marginTop: 16,
                      paddingTop: 14,
                      borderTop: '1px solid #EFEEEA',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Quỹ lượt cắt:
                    </span>
                    <span style={{ font: "500 12px 'IBM Plex Mono', monospace", color: '#1B1B19' }}>
                      Đã dùng {data.cutQuota.consumedCuts.toLocaleString('vi-VN')} /{' '}
                      {data.cutQuota.allocatedCuts.toLocaleString('vi-VN')}
                    </span>
                    <span style={{ font: "500 11.5px 'IBM Plex Mono', monospace", color: '#2E7D5B' }}>
                      (còn {data.cutQuota.remainingCuts.toLocaleString('vi-VN')} lượt · {100 - cutPercent}%)
                    </span>
                  </div>
                )}
              </div>

              {/* Lịch sử điều chỉnh gói */}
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
                    padding: '12px 16px',
                    borderBottom: '1px solid #E4E3DE',
                    font: "600 12.5px 'IBM Plex Sans', sans-serif",
                    color: '#1B1B19',
                  }}
                >
                  Lịch sử gói & phân bổ quỹ
                </div>
                <div className="pcut-table-scroll">
                  <div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '130px 1fr 110px 130px',
                        padding: '9px 16px',
                        background: '#F1F0EC',
                        borderBottom: '1px solid #E4E3DE',
                        font: "600 10.5px 'IBM Plex Sans', sans-serif",
                        letterSpacing: '0.04em',
                        color: '#6E6D68',
                      }}
                    >
                      <span>Ngày</span>
                      <span>Nội dung</span>
                      <span style={{ textAlign: 'right' }}>Biến động</span>
                      <span style={{ textAlign: 'right' }}>Thao tác</span>
                    </div>
                    {data.recentHistory.length === 0 ? (
                      <div
                        style={{
                          padding: '18px 16px',
                          font: "400 12px 'IBM Plex Sans', sans-serif",
                          color: '#8A8983',
                          textAlign: 'center',
                        }}
                      >
                        Chưa có lịch sử điều chỉnh gói.
                      </div>
                    ) : (
                      data.recentHistory.map(item => (
                        <div
                          key={item.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '130px 1fr 110px 130px',
                            alignItems: 'center',
                            padding: '10px 16px',
                            borderBottom: '1px solid #EFEEEA',
                            font: "400 12px 'IBM Plex Sans', sans-serif",
                            color: '#1B1B19',
                          }}
                        >
                          <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#6E6D68' }}>
                            {dayjs(item.createdAt).format('DD/MM/YYYY')}
                          </span>
                          <span style={{ color: '#1B1B19', paddingRight: 10 }}>{item.notes || '—'}</span>
                          <span
                            style={{
                              textAlign: 'right',
                              fontFamily: "'IBM Plex Mono', monospace",
                              color:
                                item.changeDays && item.changeDays > 0
                                  ? '#2E7D5B'
                                  : item.changeDays && item.changeDays < 0
                                    ? '#C2452D'
                                    : '#6E6D68',
                            }}
                          >
                            {item.changeDays !== null && item.changeDays !== undefined && item.changeDays !== 0
                              ? `${item.changeDays > 0 ? `+${item.changeDays}` : item.changeDays} ngày`
                              : '—'}
                          </span>
                          <span style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 11,
                                background: '#F1F0EC',
                                font: "500 10.5px 'IBM Plex Mono', monospace",
                                color: '#35342F',
                              }}
                            >
                              {item.action}
                            </span>
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Quyền của gói hiện tại matching Dealer Portal.dc.html */}
            <div
              style={{
                padding: '16px 18px',
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
              }}
            >
              <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                Quyền của gói hiện tại
              </div>
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
                {perks.map(label => (
                  <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#2E7D5B"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flex: 'none', marginTop: 2 }}
                    >
                      <path d="M5 12.5 10 17.5 19.5 7" />
                    </svg>
                    <span
                      style={{
                        font: "400 11.5px/1.5 'IBM Plex Sans', sans-serif",
                        color: '#35342F',
                      }}
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid #EFEEEA',
                  font: "400 11px/1.6 'IBM Plex Sans', sans-serif",
                  color: '#8A8983',
                }}
              >
                Phần mềm cần kết nối mạng để đăng nhập và tải mẫu. Mất mạng, thợ không mở được app. Để mở rộng số
                ghế hoặc gia hạn gói, vui lòng liên hệ Quản trị hệ thống.
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
