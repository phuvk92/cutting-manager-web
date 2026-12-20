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
  const isPkgActive = pkg ? pkg.active && !pkg.expired : false
  const statusPill = !pkg
    ? { label: '—', bg: '#F1F0EC', color: '#6E6D68' }
    : pkg.expired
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader title="Gói cước của tôi" subtitle="Ghế license và thiết bị" />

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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Main Plan Card matching Dealer Portal.dc.html */}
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

              <div className="pcut-dp-grid-2" style={{ marginTop: 18 }}>
                <div>
                  <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                    Tài khoản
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
              </div>
            </div>

            {/* Quỹ ngày & Quỹ lượt cắt thực tế */}
            <div className="pcut-dp-grid-2">
              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                    Quỹ ngày tài khoản
                  </span>
                  <span style={{ font: "400 11px 'IBM Plex Mono', monospace", color: '#5B2BB0' }}>
                    còn {pkg.remainingAllocatedDays.toLocaleString('vi-VN')} ngày
                  </span>
                </div>
                <div
                  style={{
                    marginTop: 10,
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
                <div style={{ marginTop: 7, font: "400 11.5px 'IBM Plex Mono', monospace", color: '#6E6D68' }}>
                  Đã phân bổ {pkg.usedAllocatedDays.toLocaleString('vi-VN')} /{' '}
                  {pkg.totalAllocatedDays.toLocaleString('vi-VN')} ngày
                </div>
              </div>

              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                    Quỹ lượt cắt
                  </span>
                  {data.cutQuota && (
                    <span style={{ font: "400 11px 'IBM Plex Mono', monospace", color: '#2E7D5B' }}>
                      còn {data.cutQuota.remainingCuts.toLocaleString('vi-VN')} lượt
                    </span>
                  )}
                </div>
                {data.cutQuota ? (
                  <>
                    <div
                      style={{
                        marginTop: 10,
                        height: 6,
                        borderRadius: 3,
                        background: '#EDEBE6',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${cutPercent}%`,
                          height: 6,
                          borderRadius: 3,
                          background: '#2E7D5B',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        font: "400 11.5px 'IBM Plex Mono', monospace",
                        color: '#6E6D68',
                      }}
                    >
                      Đã dùng {data.cutQuota.consumedCuts.toLocaleString('vi-VN')} /{' '}
                      {data.cutQuota.allocatedCuts.toLocaleString('vi-VN')} lượt
                    </div>
                  </>
                ) : (
                  <div style={{ marginTop: 10, font: "400 12px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                    Chưa có cấu hình hạn mức lượt cắt riêng cho đại lý.
                  </div>
                )}
              </div>
            </div>

            {/* Lịch sử điều chỉnh gói */}
            {data.recentHistory.length > 0 && (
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
                  Lịch sử gói & phân bổ quỹ gần đây
                </div>
                {data.recentHistory.map(item => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 16px',
                      borderBottom: '1px solid #EFEEEA',
                      font: "400 12px 'IBM Plex Sans', sans-serif",
                    }}
                  >
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: '#F1F0EC',
                        font: "500 10.5px 'IBM Plex Mono', monospace",
                        color: '#35342F',
                      }}
                    >
                      {item.action}
                    </span>
                    <span style={{ flex: 1, color: '#35342F' }}>{item.notes || '—'}</span>
                    {item.changeDays !== null && item.changeDays !== undefined && item.changeDays !== 0 && (
                      <span
                        style={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          color: item.changeDays > 0 ? '#2E7D5B' : '#C2452D',
                        }}
                      >
                        {item.changeDays > 0 ? `+${item.changeDays}` : item.changeDays} ngày
                      </span>
                    )}
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: '#8A8983' }}>
                      {dayjs(item.createdAt).format('DD/MM/YYYY HH:mm')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
