import React from 'react'
import { Card, Col, Empty, Progress, Row, Skeleton, Table, Tag, Typography } from 'antd'
import {
  ApiOutlined,
  CheckCircleOutlined,
  DesktopOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { ActivityOverviewData } from '@/types/activityHistory'

const { Text } = Typography

interface ActivityAnalyticsProps {
  data: ActivityOverviewData | null
  loading: boolean
  isAdmin: boolean
  onSelectUsername?: (username: string) => void
}

export const ActivityAnalytics: React.FC<ActivityAnalyticsProps> = ({
  data,
  loading,
  isAdmin,
  onSelectUsername,
}) => {
  if (loading) {
    return (
      <Row gutter={[12, 12]}>
        <Col xs={24} md={12}>
          <Card style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8 }}>
            <Skeleton active paragraph={{ rows: 4 }} />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8 }}>
            <Skeleton active paragraph={{ rows: 4 }} />
          </Card>
        </Col>
      </Row>
    )
  }

  const auditStats = data?.auditV2Stats
  const cutStats = data?.cutQuotaStats
  const shareStats = data?.shareStats

  return (
    <Row gutter={[12, 12]}>
      {isAdmin && (auditStats || cutStats || shareStats) && (
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title={
              <span style={{ color: '#111827', fontWeight: 600 }}>
                <CheckCircleOutlined style={{ color: '#16A34A', marginRight: 6 }} />
                Tổng hợp Quota lượt cắt, Chia sẻ SVG & API V2
              </span>
            }
            style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8, height: '100%' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {auditStats ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: '#475569', fontSize: 13 }}>
                      API V2 Thành công: <strong style={{ color: '#16A34A' }}>{auditStats.successCount.toLocaleString('vi-VN')}</strong>
                    </span>
                    <span style={{ color: '#475569', fontSize: 13 }}>
                      API V2 Thất bại: <strong style={{ color: '#DC2626' }}>{auditStats.failCount.toLocaleString('vi-VN')}</strong>
                    </span>
                  </div>
                  <Progress
                    percent={Number(auditStats.successRate.toFixed(1))}
                    strokeColor="#16A34A"
                    railColor="#FEE2E2"
                  />
                </>
              ) : (
                <div style={{ fontSize: 12.5, color: '#475569' }}>
                  Tỷ lệ API V2: <Text type="secondary">Chưa có dữ liệu</Text>
                </div>
              )}
              {cutStats && (
                <div
                  style={{
                    marginTop: 4,
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: 6,
                    border: '1px solid #E5E7EB',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 12.5,
                    color: '#475569',
                  }}
                >
                  <span>
                    Lượt còn lại: <strong style={{ color: '#2563EB' }}>{cutStats.totalRemainingCuts.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Điều chỉnh ròng: <strong style={{ color: '#111827' }}>{cutStats.totalAdjustedCuts.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Đại lý có quota: <strong style={{ color: '#111827' }}>{cutStats.totalDealersWithQuota.toLocaleString('vi-VN')}</strong>
                  </span>
                </div>
              )}
              {shareStats && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12.5, color: '#475569' }}>
                  <span>
                    Tổng chia sẻ: <strong style={{ color: '#111827' }}>{shareStats.totalShares.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Đang hiệu lực: <strong style={{ color: '#16A34A' }}>{shareStats.activeShares.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Đã thu hồi: <strong style={{ color: '#DC2626' }}>{shareStats.revokedShares.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Preview chia sẻ: <strong style={{ color: '#111827' }}>{shareStats.totalPreviews.toLocaleString('vi-VN')}</strong>
                  </span>
                  <span>
                    Download chia sẻ: <strong style={{ color: '#111827' }}>{shareStats.totalDownloads.toLocaleString('vi-VN')}</strong>
                  </span>
                </div>
              )}
            </div>
          </Card>
        </Col>
      )}

      {isAdmin && auditStats && (
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title={
              <span style={{ color: '#111827', fontWeight: 600 }}>
                <UserOutlined style={{ color: '#2563EB', marginRight: 6 }} />
                Top User hoạt động API V2
              </span>
            }
            style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8, height: '100%' }}
          >
            <Table
              dataSource={auditStats.topUsers || []}
              rowKey="username"
              size="small"
              pagination={false}
              locale={{ emptyText: <Empty description="Chưa có lịch sử hoạt động" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              onRow={
                onSelectUsername
                  ? record => ({
                      onClick: () => onSelectUsername(record.username),
                      style: { cursor: 'pointer' },
                    })
                  : undefined
              }
              columns={[
                {
                  title: 'Username',
                  dataIndex: 'username',
                  render: (u: string, row) => (
                    <span>
                      <Text strong style={{ color: '#2563EB' }}>{u}</Text>{' '}
                      {row.role && <Tag style={{ fontSize: 10 }}>{row.role}</Tag>}
                    </span>
                  ),
                },
                {
                  title: 'Số lượt',
                  dataIndex: 'count',
                  align: 'right' as const,
                  render: (cnt: number) => (
                    <Text strong style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                      {cnt.toLocaleString('vi-VN')}
                    </Text>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      )}

      {isAdmin && auditStats && (
        <Col xs={24} lg={12}>
          <Card
            size="small"
            title={
              <span style={{ color: '#111827', fontWeight: 600 }}>
                <ApiOutlined style={{ color: '#2563EB', marginRight: 6 }} />
                Top Endpoint API V2
              </span>
            }
            style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8, height: '100%' }}
          >
            <Table
              dataSource={auditStats.topEndpoints || []}
              rowKey={r => `${r.httpMethod}:${r.endpoint}`}
              size="small"
              pagination={false}
              locale={{ emptyText: <Empty description="Chưa có lịch sử hoạt động" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              columns={[
                {
                  title: 'Endpoint',
                  dataIndex: 'endpoint',
                  render: (ep: string, r) => (
                    <span>
                      <Tag color="blue" style={{ fontSize: 10 }}>{r.httpMethod}</Tag>
                      <Text style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{ep}</Text>
                    </span>
                  ),
                },
                {
                  title: 'Số lượt',
                  dataIndex: 'count',
                  align: 'right' as const,
                  render: (c: number) => c.toLocaleString('vi-VN'),
                },
                {
                  title: 'Avg (ms)',
                  dataIndex: 'avgLatencyMs',
                  align: 'right' as const,
                  render: (ms: number) => `${ms} ms`,
                },
              ]}
            />
          </Card>
        </Col>
      )}

      <Col xs={24} lg={isAdmin && auditStats ? 12 : 24}>
        <Card
          size="small"
          title={
            <span style={{ color: '#111827', fontWeight: 600 }}>
              <DesktopOutlined style={{ color: '#2563EB', marginRight: 6 }} />
              Tình trạng thiết bị & Phiên ({isAdmin ? 'Toàn hệ thống' : 'Phạm vi đại lý'})
            </span>
          }
          style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8, height: '100%' }}
        >
          {data?.deviceStats || data?.sessionSummary ? (
            <Row gutter={[12, 12]}>
              <Col xs={12} sm={6}>
                <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: 11.5, color: '#475569' }}>Online realtime</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#16A34A', fontFamily: "'IBM Plex Mono', monospace" }}>
                    {(data.sessionSummary?.onlineUsers ?? data.deviceStats?.onlineNow ?? data.deviceStats?.activeNow ?? 0).toLocaleString('vi-VN')}
                  </div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: 11.5, color: '#475569' }}>Thiết bị cấp phép</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#2563EB', fontFamily: "'IBM Plex Mono', monospace" }}>
                    {(data.deviceStats?.registered ?? data.sessionSummary?.activeDevices ?? 0).toLocaleString('vi-VN')}
                  </div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: 11.5, color: '#475569' }}>Phiên Keycloak hiệu lực</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#2563EB', fontFamily: "'IBM Plex Mono', monospace" }}>
                    {(data.sessionSummary?.activeSessionsCount ?? data.deviceStats?.activeSessions ?? 0).toLocaleString('vi-VN')}
                  </div>
                </div>
              </Col>
              <Col xs={12} sm={6}>
                <div style={{ padding: 10, background: '#F8FAFC', borderRadius: 6, border: '1px solid #E5E7EB' }}>
                  <div style={{ fontSize: 11.5, color: '#475569' }}>Thiết bị đã thu hồi</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#DC2626', fontFamily: "'IBM Plex Mono', monospace" }}>
                    {(data.sessionSummary?.revokedDevices ?? data.deviceStats?.revokedDevices ?? 0).toLocaleString('vi-VN')}
                  </div>
                </div>
              </Col>
            </Row>
          ) : (
            <Empty description="Chưa có dữ liệu" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          )}
        </Card>
      </Col>
    </Row>
  )
}
