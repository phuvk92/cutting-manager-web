import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Skeleton, Tooltip } from 'antd'
import dayjs from 'dayjs'
import axios from 'axios'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { DealerPortalOverviewV2 } from '@/types/dealerPortal'
import { useAuthStore } from '@/stores/authStore'
import { extractApiError } from '@/utils/error'

function formatPercent(val: number | null): string {
  if (val === null || val === undefined) return 'Chưa có dữ liệu'
  return `${String(val).replace('.', ',')}%`
}

export const DealerDashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [data, setData] = useState<DealerPortalOverviewV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)

  const loadOverview = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    setNotLinked(false)
    try {
      const res = await dealerPortalService.getOverview(signal)
      setData(res)
    } catch (err) {
      if (axios.isCancel(err)) return
      const apiErr = extractApiError(err, 'Không thể tải dữ liệu tổng quan xưởng')
      if (apiErr.code === 'DEALER_NOT_LINKED') {
        setNotLinked(true)
        setError(apiErr.message)
      } else {
        setError(apiErr.message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadOverview(controller.signal)
    return () => controller.abort()
  }, [loadOverview])

  const subtitle = data
    ? `${data.dealer.name} · cập nhật lúc ${dayjs(data.generatedAt).format('HH:mm DD/MM/YYYY')}`
    : `${user?.dealerName || 'Xưởng của bạn'} · dữ liệu thực tế từ hệ thống`

  const maxBar = data?.maxDailyJobs || 0
  const lowThreshold = maxBar > 0 ? Math.max(1, Math.round(maxBar * 0.3)) : 0

  const formatMeters = (val?: number | null) => {
    if (val === null || val === undefined) return 'Chưa có dữ liệu'
    return `${String(val).replace('.', ',')} m`
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader
        title="Tổng quan xưởng"
        subtitle={subtitle}
      />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={error} />
        ) : error && !data ? (
          <div
            style={{
              padding: 18,
              background: '#FAE7E3',
              border: '1px solid #F2C6BD',
              borderRadius: 6,
              color: '#A93823',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <span style={{ font: "500 12.5px 'IBM Plex Sans', sans-serif" }}>{error}</span>
            <Button size="small" onClick={() => loadOverview()}>
              Thử lại
            </Button>
          </div>
        ) : loading && !data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Skeleton active paragraph={{ rows: 2 }} />
            <Skeleton active paragraph={{ rows: 5 }} />
          </div>
        ) : data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 4 KPI CARDS matching Dealer Portal.dc.html */}
            <div className="pcut-dp-kpi-4" style={{ gap: 14 }}>
              <div
                style={{
                  padding: '14px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Lượt cắt hôm qua
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font: "500 26px 'IBM Plex Mono', monospace",
                    color: '#1B1B19',
                  }}
                >
                  {data.kpis.yesterdayJobs.toLocaleString('vi-VN')}
                </div>
                <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Hôm nay:{' '}
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#35342F' }}>
                    {data.kpis.todayJobs.toLocaleString('vi-VN')}
                  </span>{' '}
                  lượt
                </div>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Thợ hoạt động
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font: "500 26px 'IBM Plex Mono', monospace",
                    color: '#1B1B19',
                  }}
                >
                  {data.kpis.activeWorkers} / {data.kpis.totalWorkers}
                </div>
                <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  {data.kpis.presenceVerified ? (
                    <>
                      Đang online:{' '}
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#2E7D5B' }}>
                        {data.kpis.onlineWorkers}
                      </span>{' '}
                      thợ
                    </>
                  ) : (
                    'Tài khoản đang kích hoạt trong xưởng'
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Phim tiêu hao tháng này
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font:
                      data.kpis.monthFilmMeters !== null && data.kpis.monthFilmMeters !== undefined
                        ? "500 26px 'IBM Plex Mono', monospace"
                        : "500 16px 'IBM Plex Sans', sans-serif",
                    color:
                      data.kpis.monthFilmMeters !== null && data.kpis.monthFilmMeters !== undefined
                        ? '#1B1B19'
                        : '#8A8983',
                    minHeight: 32,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {formatMeters(data.kpis.monthFilmMeters)}
                </div>
                <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  {data.kpis.avgFilmMetersPerJob !== null && data.kpis.avgFilmMetersPerJob !== undefined
                    ? `trung bình ${String(data.kpis.avgFilmMetersPerJob).replace('.', ',')} m / job`
                    : 'Chưa có số liệu mét phim'}
                </div>
              </div>

              <div
                style={{
                  padding: '14px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Tỷ lệ cắt lỗi
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font:
                      data.kpis.errorRatePercent === null
                        ? "500 16px 'IBM Plex Sans', sans-serif"
                        : "500 26px 'IBM Plex Mono', monospace",
                    color:
                      data.kpis.errorRatePercent === null
                        ? '#8A8983'
                        : data.kpis.errorRatePercent >= 5
                          ? '#C2452D'
                          : '#1B1B19',
                    minHeight: 32,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {formatPercent(data.kpis.errorRatePercent)}
                </div>
                <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  14 ngày: {data.kpis.errorJobs14Days} lỗi / {data.kpis.totalJobs14Days} job
                </div>
              </div>
            </div>

            {/* CHART + ALERTS */}
            <div className="pcut-dp-split-main">
              {/* 14-day output bar chart */}
              <div
                style={{
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                  padding: '16px 18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                    Sản lượng theo ngày
                  </span>
                  <span style={{ font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                    {data.chartRangeLabel}
                  </span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      font: "400 11px 'IBM Plex Mono', monospace",
                      color: '#6E6D68',
                    }}
                  >
                    cao nhất {maxBar}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: 18,
                    height: 150,
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 10,
                  }}
                >
                  {data.dailyOutput.map(point => {
                    const heightPx =
                      maxBar > 0 && point.totalJobs > 0
                        ? Math.max(6, Math.round((point.totalJobs / maxBar) * 134))
                        : 3
                    const barColor =
                      point.totalJobs === 0
                        ? '#E4E3DE'
                        : point.totalJobs < lowThreshold
                          ? '#DDD2FA'
                          : '#7C3AED'
                    return (
                      <Tooltip
                        key={point.date}
                        title={`${dayjs(point.date).format('DD/MM/YYYY')}: ${point.totalJobs} job (${point.errorJobs} lỗi)`}
                      >
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 7,
                            cursor: 'default',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              borderRadius: '3px 3px 0 0',
                              background: barColor,
                              height: heightPx,
                              transition: 'height 0.2s ease',
                            }}
                          />
                          <span
                            style={{
                              font: "400 9.5px 'IBM Plex Mono', monospace",
                              color: '#A3A29C',
                            }}
                          >
                            {point.dayLabel}
                          </span>
                        </div>
                      </Tooltip>
                    )
                  })}
                </div>
              </div>

              {/* Alerts */}
              <div
                style={{
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    padding: '14px 16px 10px',
                    font: "600 12.5px 'IBM Plex Sans', sans-serif",
                    color: '#1B1B19',
                  }}
                >
                  Cần chú ý
                </div>
                {data.alerts.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 16px',
                      borderTop: '1px solid #EFEEEA',
                      font: "400 12px 'IBM Plex Sans', sans-serif",
                      color: '#8A8983',
                    }}
                  >
                    Tất cả chỉ số gói cước và thợ cắt đang ổn định.
                  </div>
                ) : (
                  data.alerts.map(alert => {
                    const dotColor =
                      alert.severity === 'danger'
                        ? '#C2452D'
                        : alert.severity === 'warn'
                          ? '#B4741E'
                          : '#2E7D5B'
                    return (
                      <div
                        key={alert.key}
                        onClick={() => alert.actionRoute && navigate(alert.actionRoute)}
                        className="pcut-dp-row"
                        style={{
                          display: 'flex',
                          gap: 10,
                          padding: '10px 16px',
                          borderTop: '1px solid #EFEEEA',
                          cursor: alert.actionRoute ? 'pointer' : 'default',
                        }}
                      >
                        <span
                          style={{
                            marginTop: 5,
                            width: 6,
                            height: 6,
                            flex: 'none',
                            borderRadius: '50%',
                            background: dotColor,
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ font: "500 12px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                            {alert.title}
                          </div>
                          <div
                            style={{
                              marginTop: 2,
                              font: "400 11px 'IBM Plex Sans', sans-serif",
                              color: '#8A8983',
                            }}
                          >
                            {alert.meta}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* WORKER OUTPUT TABLE */}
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
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 16px',
                  borderBottom: '1px solid #E4E3DE',
                }}
              >
                <span style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                  Sản lượng theo thợ
                </span>
                <span
                  style={{
                    marginLeft: 'auto',
                    font: "400 11px 'IBM Plex Sans', sans-serif",
                    color: '#8A8983',
                  }}
                >
                  {data.workerStatsPeriodLabel}
                </span>
              </div>

              <div className="pcut-table-scroll">
                <div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 110px 110px 130px 140px',
                      padding: '8px 16px',
                      background: '#F1F0EC',
                      borderBottom: '1px solid #E4E3DE',
                      font: "600 10.5px 'IBM Plex Sans', sans-serif",
                      letterSpacing: '0.04em',
                      color: '#6E6D68',
                    }}
                  >
                    <span>Thợ</span>
                    <span style={{ textAlign: 'right' }}>Job</span>
                    <span style={{ textAlign: 'right' }}>Cắt lỗi</span>
                    <span style={{ textAlign: 'right' }}>Phim dùng</span>
                    <span style={{ textAlign: 'right' }}>Ca gần nhất</span>
                  </div>

                  {data.workerStats.length === 0 ? (
                    <div
                      style={{
                        padding: '20px 16px',
                        font: "400 12px 'IBM Plex Sans', sans-serif",
                        color: '#8A8983',
                        textAlign: 'center',
                      }}
                    >
                      Chưa có ca cắt nào trong {data.workerStatsPeriodLabel.toLowerCase()}.
                    </div>
                  ) : (
                    data.workerStats.map(w => {
                      const errVal = w.errorRatePercent ?? 0
                      const errColor =
                        errVal >= 3 ? '#C2452D' : errVal > 0 ? '#35342F' : '#2E7D5B'
                      return (
                        <div
                          key={w.username}
                          className="pcut-dp-row"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 110px 110px 130px 140px',
                            padding: '10px 16px',
                            borderBottom: '1px solid #EFEEEA',
                            font: "400 12px 'IBM Plex Sans', sans-serif",
                            color: '#1B1B19',
                          }}
                        >
                          <span style={{ fontWeight: 500 }} title={`@${w.username}`}>
                            {w.fullName}
                          </span>
                          <span style={{ textAlign: 'right', fontFamily: "'IBM Plex Mono', monospace" }}>
                            {w.totalJobs}
                          </span>
                          <span
                            style={{
                              textAlign: 'right',
                              fontFamily: "'IBM Plex Mono', monospace",
                              color: errColor,
                            }}
                          >
                            {w.errorRatePercent !== null
                              ? `${String(w.errorRatePercent).replace('.', ',')}%`
                              : '—'}
                          </span>
                          <span
                            style={{
                              textAlign: 'right',
                              fontFamily: "'IBM Plex Mono', monospace",
                              color: '#35342F',
                            }}
                          >
                            {w.totalFilmMeters !== null && w.totalFilmMeters !== undefined
                              ? `${String(w.totalFilmMeters).replace('.', ',')} m`
                              : '—'}
                          </span>
                          <span
                            style={{
                              textAlign: 'right',
                              fontFamily: "'IBM Plex Mono', monospace",
                              color: '#6E6D68',
                            }}
                          >
                            {w.lastCutAt ? dayjs(w.lastCutAt).format('DD/MM HH:mm') : '—'}
                          </span>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
