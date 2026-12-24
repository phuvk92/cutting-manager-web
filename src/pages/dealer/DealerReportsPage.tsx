import React, { useCallback, useEffect, useState } from 'react'
import { Button, Skeleton } from 'antd'
import axios from 'axios'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { DealerPortalReportV2, DealerReportPeriod } from '@/types/dealerPortal'
import { extractApiError } from '@/utils/error'

const PERIOD_OPTIONS: Array<{ value: DealerReportPeriod; label: string }> = [
  { value: 'WEEK', label: 'Tuần' },
  { value: 'MONTH', label: 'Tháng' },
  { value: 'QUARTER', label: 'Quý' },
]

export const DealerReportsPage: React.FC = () => {
  const [period, setPeriod] = useState<DealerReportPeriod>('MONTH')
  const [report, setReport] = useState<DealerPortalReportV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)

  const loadReport = useCallback(async (selectedPeriod: DealerReportPeriod, signal?: AbortSignal) => {
    setLoading(true)
    setError(null)
    setNotLinked(false)
    try {
      const res = await dealerPortalService.getReports(selectedPeriod, signal)
      setReport(res)
    } catch (err) {
      if (axios.isCancel(err)) return
      const apiErr = extractApiError(err, 'Không thể tải dữ liệu báo cáo')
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
    loadReport(period, controller.signal)
    return () => controller.abort()
  }, [period, loadReport])

  const handlePrintPdf = () => {
    window.print()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader title="Báo cáo" subtitle="Sản lượng cắt trong phạm vi xưởng" />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={error} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Period Controls */}
            <div
              className="pcut-dp-no-print"
              style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
            >
              <div style={{ display: 'flex', gap: 6 }}>
                {PERIOD_OPTIONS.map(opt => {
                  const active = period === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPeriod(opt.value)}
                      style={{
                        padding: '6px 11px',
                        background: active ? '#F1EDFC' : '#FFFFFF',
                        border: active ? '1px solid #D6C7F7' : '1px solid #D8D7D2',
                        borderRadius: 5,
                        font: active
                          ? "500 11.5px 'IBM Plex Sans', sans-serif"
                          : "400 11.5px 'IBM Plex Sans', sans-serif",
                        color: active ? '#5B2BB0' : '#6E6D68',
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              {report && (
                <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  {report.periodLabel}
                </span>
              )}
              <button
                type="button"
                className="pcut-dp-btn-secondary"
                onClick={handlePrintPdf}
                disabled={loading || !report}
                style={{ marginLeft: 'auto' }}
              >
                Tải PDF
              </button>
            </div>

            {error && !report ? (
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
                <Button size="small" onClick={() => loadReport(period)}>
                  Thử lại
                </Button>
              </div>
            ) : loading && !report ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : report ? (
              <>
                {/* 4 KPI Summary Cards matching Dealer Portal.dc.html */}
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
                      Tổng job
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        font: "500 24px 'IBM Plex Mono', monospace",
                        color: '#1B1B19',
                      }}
                    >
                      {report.totalJobs.toLocaleString('vi-VN')}
                    </div>
                    <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#2E7D5B' }}>
                      Hoàn tất: {report.completedJobs.toLocaleString('vi-VN')}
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
                      Xe đã làm
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        font: "500 24px 'IBM Plex Mono', monospace",
                        color: '#1B1B19',
                      }}
                    >
                      {report.uniqueVehicles.toLocaleString('vi-VN')}
                    </div>
                    <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                      {report.uniqueWorkers} thợ · {report.totalCutsConsumed.toLocaleString('vi-VN')} lượt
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
                      Phim tiêu hao
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        font:
                          report.totalFilmMeters !== null
                            ? "500 24px 'IBM Plex Mono', monospace"
                            : "500 15px 'IBM Plex Sans', sans-serif",
                        color: report.totalFilmMeters !== null ? '#1B1B19' : '#8A8983',
                        minHeight: 30,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {report.totalFilmMeters !== null
                        ? `${String(report.totalFilmMeters).replace('.', ',')} m`
                        : 'Chưa có dữ liệu'}
                    </div>
                    <div style={{ marginTop: 4, font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                      trong kỳ {report.periodLabel}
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
                      Hao phí do cắt lại
                    </div>
                    <div
                      style={{
                        marginTop: 7,
                        font:
                          report.wastedFilmMeters !== null && report.wastedFilmMeters !== undefined
                            ? "500 24px 'IBM Plex Mono', monospace"
                            : "500 15px 'IBM Plex Sans', sans-serif",
                        color:
                          report.wastedFilmMeters !== null && report.wastedFilmMeters !== undefined
                            ? '#1B1B19'
                            : '#8A8983',
                        minHeight: 30,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {report.wastedFilmMeters !== null && report.wastedFilmMeters !== undefined
                        ? `${String(report.wastedFilmMeters).replace('.', ',')} m`
                        : 'Chưa có dữ liệu'}
                    </div>
                    <div
                      style={{
                        marginTop: 4,
                        font: "400 11px 'IBM Plex Sans', sans-serif",
                        color: report.errorJobs > 0 ? '#B4741E' : '#2E7D5B',
                      }}
                    >
                      {report.errorJobs} job cần cắt lại / lệch dao
                    </div>
                  </div>
                </div>

                {/* 2-Column Horizontal Bars matching Dealer Portal.dc.html */}
                <div className="pcut-dp-grid-2" style={{ gap: 16 }}>
                  <div
                    style={{
                      padding: '16px 18px',
                      background: '#FBFBFA',
                      border: '1px solid #E4E3DE',
                      borderRadius: 6,
                    }}
                  >
                    <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                      Mẫu xe làm nhiều nhất
                    </div>
                    {report.topModels.length === 0 ? (
                      <div
                        style={{
                          marginTop: 14,
                          font: "400 12px 'IBM Plex Sans', sans-serif",
                          color: '#8A8983',
                        }}
                      >
                        Chưa có dữ liệu mẫu xe nào trong kỳ {report.periodLabel}.
                      </div>
                    ) : (
                      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
                        {report.topModels.map(m => (
                          <div key={m.vehicleLabel} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span
                              title={m.vehicleLabel}
                              style={{
                                width: 168,
                                flex: 'none',
                                font: "400 12px 'IBM Plex Sans', sans-serif",
                                color: '#1B1B19',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {m.vehicleLabel}
                            </span>
                            <span
                              style={{
                                flex: 1,
                                height: 8,
                                borderRadius: 4,
                                background: '#EDEBE6',
                                overflow: 'hidden',
                              }}
                            >
                              <span
                                style={{
                                  display: 'block',
                                  height: 8,
                                  borderRadius: 4,
                                  background: '#7C3AED',
                                  width: `${m.sharePercent}%`,
                                }}
                              />
                            </span>
                            <span
                              style={{
                                width: 44,
                                textAlign: 'right',
                                font: "400 11.5px 'IBM Plex Mono', monospace",
                                color: '#35342F',
                              }}
                            >
                              {m.jobCount}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      padding: '16px 18px',
                      background: '#FBFBFA',
                      border: '1px solid #E4E3DE',
                      borderRadius: 6,
                    }}
                  >
                    <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                      Nguyên nhân cắt lỗi
                    </div>
                    {!report.errorCauses || report.errorCauses.length === 0 ? (
                      <div
                        style={{
                          marginTop: 14,
                          font: "400 12px 'IBM Plex Sans', sans-serif",
                          color: '#2E7D5B',
                        }}
                      >
                        Không có lỗi cắt nào ghi nhận trong kỳ {report.periodLabel}.
                      </div>
                    ) : (
                      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
                        {report.errorCauses.map(c => (
                          <div key={c.code} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span
                              title={c.label}
                              style={{
                                width: 168,
                                flex: 'none',
                                font: "400 12px 'IBM Plex Sans', sans-serif",
                                color: '#1B1B19',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {c.label}
                            </span>
                            <span
                              style={{
                                flex: 1,
                                height: 8,
                                borderRadius: 4,
                                background: '#EDEBE6',
                                overflow: 'hidden',
                              }}
                            >
                              <span
                                style={{
                                  display: 'block',
                                  height: 8,
                                  borderRadius: 4,
                                  background: c.color || '#B4741E',
                                  width: `${c.sharePercent}%`,
                                }}
                              />
                            </span>
                            <span
                              style={{
                                width: 44,
                                textAlign: 'right',
                                font: "400 11.5px 'IBM Plex Mono', monospace",
                                color: '#35342F',
                              }}
                            >
                              {c.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
