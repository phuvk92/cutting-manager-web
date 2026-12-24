import React, { useCallback, useEffect, useState } from 'react'
import { Button, Empty, Pagination, Skeleton } from 'antd'
import axios from 'axios'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { DealerPortalLibraryV2 } from '@/types/dealerPortal'
import { useAuthStore } from '@/stores/authStore'
import { extractApiError } from '@/utils/error'

function formatStorageSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1).replace('.', ',')} GB`
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export const DealerLibraryPage: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [data, setData] = useState<DealerPortalLibraryV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const size = 20

  const loadLibrary = useCallback(
    async (signal?: AbortSignal) => {
      if (!user?.dealerId) {
        setNotLinked(true)
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      setNotLinked(false)
      try {
        const res = await dealerPortalService.getLibrary(
          { search: search || undefined, page, size },
          signal
        )
        setData(res)
      } catch (err) {
        if (axios.isCancel(err)) return
        const apiErr = extractApiError(err, 'Không thể tải dữ liệu kho mẫu riêng')
        if (apiErr.code === 'DEALER_NOT_LINKED') {
          setNotLinked(true)
        }
        setError(apiErr.message)
      } finally {
        setLoading(false)
      }
    },
    [user?.dealerId, search, page]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadLibrary(controller.signal)
    return () => controller.abort()
  }, [loadLibrary])

  const items = data?.items?.content || []
  const total = data?.items?.totalElements || 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader
        title="Kho mẫu riêng"
        subtitle="Mẫu do xưởng tự nạp, chỉ thợ của bạn nhìn thấy"
      />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={error} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 3 KPI Summary Cards matching Dealer Portal.dc.html */}
            <div className="pcut-dp-kpi-3">
              <div
                style={{
                  padding: '13px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Mẫu dùng chung từ hệ thống
                </div>
                <div
                  style={{
                    marginTop: 6,
                    font: "500 22px 'IBM Plex Mono', monospace",
                    color: '#1B1B19',
                  }}
                >
                  {data ? data.systemTemplateCount.toLocaleString('vi-VN') : '—'}
                </div>
              </div>

              <div
                style={{
                  padding: '13px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Mẫu riêng của xưởng
                </div>
                <div
                  style={{
                    marginTop: 6,
                    font: "500 22px 'IBM Plex Mono', monospace",
                    color: '#5B2BB0',
                  }}
                >
                  {data ? data.dealerTemplateCount.toLocaleString('vi-VN') : '—'}
                </div>
              </div>

              <div
                style={{
                  padding: '13px 16px',
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                  Dung lượng đã dùng
                </div>
                <div
                  style={{
                    marginTop: 6,
                    font: "500 22px 'IBM Plex Mono', monospace",
                    color: '#1B1B19',
                  }}
                >
                  {data ? formatStorageSize(data.usedStorageBytes) : '—'}
                </div>
              </div>
            </div>

            {/* Search Toolbar matching Dealer Portal.dc.html */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '6px 10px',
                  background: '#FFFFFF',
                  border: '1px solid #D8D7D2',
                  borderRadius: 5,
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#8A8983"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 21 21" />
                </svg>
                <input
                  value={searchInput}
                  onChange={e => {
                    const v = e.target.value
                    setSearchInput(v)
                    if (!v) {
                      setSearch('')
                      setPage(0)
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      setSearch(searchInput.trim())
                      setPage(0)
                    }
                  }}
                  placeholder="Tìm mẫu trong kho riêng"
                  style={{
                    width: 200,
                    border: 0,
                    outline: 'none',
                    background: 'transparent',
                    font: "400 11.5px 'IBM Plex Sans', sans-serif",
                    color: '#1B1B19',
                  }}
                />
              </div>

              <button
                type="button"
                className="pcut-dp-btn-secondary"
                onClick={() => navigate('/admin/user-saved-files')}
                style={{ marginLeft: 'auto' }}
              >
                Xem chi tiết bản lưu mã hoá
              </button>
            </div>

            {error && !data && (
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
                <Button size="small" onClick={() => loadLibrary()}>
                  Thử lại
                </Button>
              </div>
            )}

            {/* Table Card matching Dealer Portal.dc.html */}
            <div
              style={{
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
                overflow: 'hidden',
              }}
            >
              <div className="pcut-table-scroll">
                <div style={{ minWidth: 740 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 140px 96px 140px 120px 110px',
                      columnGap: 14,
                      padding: '9px 16px',
                      background: '#F1F0EC',
                      borderBottom: '1px solid #E4E3DE',
                      font: "600 10.5px 'IBM Plex Sans', sans-serif",
                      letterSpacing: '0.04em',
                      color: '#6E6D68',
                    }}
                  >
                    <span>Mẫu xe / Tên file</span>
                    <span>Nhóm chi tiết</span>
                    <span style={{ textAlign: 'right' }}>Dung lượng</span>
                    <span>Người nạp</span>
                    <span>Ngày nạp</span>
                    <span style={{ textAlign: 'right' }}>Trạng thái</span>
                  </div>

                  {loading && items.length === 0 ? (
                    <div style={{ padding: 20 }}>
                      <Skeleton active paragraph={{ rows: 4 }} />
                    </div>
                  ) : items.length === 0 ? (
                    <div style={{ padding: '28px 16px', textAlign: 'center' }}>
                      <Empty
                        description={
                          search
                            ? 'Không tìm thấy mẫu nào phù hợp trong kho riêng.'
                            : 'Xưởng chưa có mẫu riêng nào.'
                        }
                      />
                    </div>
                  ) : (
                    items.map(item => {
                      const title = [item.brandName, item.modelName].filter(Boolean).join(' ')
                      const label = title ? `${title} — ${item.fileName}` : item.fileName
                      return (
                        <div
                          key={item.id}
                          className="pcut-dp-row"
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 140px 96px 140px 120px 110px',
                            columnGap: 14,
                            alignItems: 'center',
                            padding: '10px 16px',
                            borderBottom: '1px solid #EFEEEA',
                            font: "400 12px 'IBM Plex Sans', sans-serif",
                            color: '#1B1B19',
                          }}
                        >
                          <span
                            title={label}
                            style={{
                              fontWeight: 500,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              paddingRight: 12,
                            }}
                          >
                            {label}
                          </span>
                          <span style={{ color: '#6E6D68' }}>{item.categoryName || '—'}</span>
                          <span style={{ textAlign: 'right', fontFamily: "'IBM Plex Mono', monospace" }}>
                            {item.fileSize ? formatStorageSize(item.fileSize) : '—'}
                          </span>
                          <span style={{ color: '#6E6D68' }}>
                            {item.uploadedByFullName || item.uploadedByUsername || '—'}
                          </span>
                          <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: '#6E6D68' }}>
                            {dayjs(item.createdAt).format('DD/MM/YYYY')}
                          </span>
                          <span style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: 11,
                                background: item.status === 'ACTIVE' ? '#E6F1EB' : '#F1F0EC',
                                font: "500 10.5px 'IBM Plex Sans', sans-serif",
                                color: item.status === 'ACTIVE' ? '#2E7D5B' : '#6E6D68',
                              }}
                            >
                              {item.status === 'ACTIVE' ? 'Hoạt động' : item.status}
                            </span>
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
                  onChange={next => setPage(next - 1)}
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
                background: '#F1F0EC',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#8A8983"
                strokeWidth="1.7"
                strokeLinecap="round"
                style={{ flex: 'none', marginTop: 1 }}
              >
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 11v5.5" />
                <path d="M12 7.8v.2" />
              </svg>
              <div style={{ font: "400 11.5px/1.6 'IBM Plex Sans', sans-serif", color: '#4A4945' }}>
                Mẫu lưu riêng thuộc phạm vi đại lý của bạn, được mã hoá an toàn trên hệ thống. Quản trị hệ thống
                không tự chỉnh sửa nội dung mẫu của từng xưởng.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
