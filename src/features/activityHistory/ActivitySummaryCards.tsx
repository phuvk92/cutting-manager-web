import React from 'react'
import { Card, Col, Row, Skeleton, Tooltip } from 'antd'
import {
  ApiOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  DesktopOutlined,
  FileTextOutlined,
  InfoCircleOutlined,
  RollbackOutlined,
  ScissorOutlined,
  ShopOutlined,
  TeamOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { ActivityOverviewData } from '@/types/activityHistory'

interface KpiCardItem {
  key: string
  label: string
  value: number | null | undefined
  accentColor: string
  icon: React.ReactNode
  tooltip?: string
}

interface ActivitySummaryCardsProps {
  data: ActivityOverviewData | null
  loading: boolean
  isAdmin: boolean
}

export const ActivitySummaryCards: React.FC<ActivitySummaryCardsProps> = ({
  data,
  loading,
  isAdmin,
}) => {
  const { t } = useTranslation('activityHistory')

  const cards: KpiCardItem[] = [
    {
      key: 'totalUsers',
      label: t('cards.totalUsers'),
      value: data?.totalUsers,
      accentColor: '#2563EB',
      icon: <TeamOutlined />,
      tooltip: isAdmin
        ? 'Tổng số tài khoản người dùng toàn hệ thống'
        : 'Tổng số tài khoản người dùng thuộc đại lý của bạn',
    },
    {
      key: 'onlineUsersNow',
      label: 'Tài khoản đang Online',
      value: data?.sessionSummary?.onlineUsers ?? data?.totalUsersActiveLogin,
      accentColor: '#16A34A',
      icon: <TeamOutlined />,
      tooltip: 'Số tài khoản có phiên Keycloak hiệu lực và heartbeat trong ngưỡng online (90s)',
    },
    {
      key: 'activeKeycloakSessions',
      label: 'Phiên Keycloak hiệu lực',
      value: data?.sessionSummary?.activeSessionsCount,
      accentColor: '#2563EB',
      icon: <DesktopOutlined />,
      tooltip: data?.sessionSummary
        ? `Web: ${data.sessionSummary.webActiveSessionsCount} · App cắt: ${data.sessionSummary.cuttingAppActiveSessionsCount}`
        : 'Tổng số phiên Keycloak đang hiệu lực',
    },
    {
      key: 'activeDevicesNow',
      label: t('cards.activeDevicesNow'),
      value: data?.deviceStats?.onlineNow ?? data?.deviceStats?.activeNow,
      accentColor: '#16A34A',
      icon: <DesktopOutlined />,
      tooltip: 'Số thiết bị có phiên hợp lệ và hoạt động gần nhất',
    },
    {
      key: 'registeredDevices',
      label: t('cards.registeredDevices'),
      value: data?.deviceStats?.registered,
      accentColor: '#2563EB',
      icon: <DesktopOutlined />,
    },
    {
      key: 'v2SavedFiles',
      label: t('cards.v2SavedFiles'),
      value: data?.v2SavedFilesCount,
      accentColor: '#2563EB',
      icon: <FileTextOutlined />,
      tooltip: 'Số bản thiết kế SVG V2 đã lưu trong phạm vi truy cập & bộ lọc thời gian',
    },
  ]

  if (isAdmin) {
    cards.push(
      {
        key: 'totalDealers',
        label: t('cards.totalDealers'),
        value: data?.totalDealers,
        accentColor: '#2563EB',
        icon: <ShopOutlined />,
      },
      {
        key: 'activeDealers',
        label: t('cards.activeDealers'),
        value: data?.activeDealers,
        accentColor: '#16A34A',
        icon: <ShopOutlined />,
      },
      {
        key: 'apiV2Requests',
        label: t('cards.apiV2Requests'),
        value: data?.auditV2Stats?.totalRequests,
        accentColor: '#2563EB',
        icon: <ApiOutlined />,
        tooltip: 'Tổng số request gọi Internal API V2 được AuditLogV2 ghi nhận',
      },
      {
        key: 'totalCutJobs',
        label: t('cards.totalCutJobs'),
        value: data?.totalCutJobs,
        accentColor: '#7C3AED',
        icon: <ScissorOutlined />,
        tooltip: 'Tổng số lệnh cắt thực tế được app cắt đẩy về qua API V2',
      },
      {
        key: 'cutQuotaConsumed',
        label: t('cards.cutQuotaConsumed'),
        value: data?.cutQuotaStats?.totalConsumedCuts,
        accentColor: '#D97706',
        icon: <ScissorOutlined />,
        tooltip: 'Tổng lượt cắt thực tế đã tiêu thụ từ sổ cái CutQuotaLedger',
      },
      {
        key: 'cutQuotaAllocated',
        label: t('cards.cutQuotaAllocated'),
        value: data?.cutQuotaStats?.totalAllocatedCuts,
        accentColor: '#2563EB',
        icon: <PlusCircleOutlined />,
      },
      {
        key: 'cutQuotaRefunded',
        label: t('cards.cutQuotaRefunded'),
        value: data?.cutQuotaStats?.totalRefundedCuts,
        accentColor: '#D97706',
        icon: <RollbackOutlined />,
      },
      {
        key: 'cutSuccess',
        label: t('cards.cutSuccess'),
        value: data?.cutQuotaStats?.totalSuccessCuts,
        accentColor: '#16A34A',
        icon: <CheckCircleOutlined />,
      },
      {
        key: 'cutFailed',
        label: t('cards.cutFailed'),
        value: data?.cutQuotaStats?.totalFailedCuts,
        accentColor: '#DC2626',
        icon: <CloseCircleOutlined />,
      },
      {
        key: 'cutQuotaRemaining',
        label: t('cards.cutQuotaRemaining'),
        value: data?.cutQuotaStats?.totalRemainingCuts,
        accentColor: '#16A34A',
        icon: <CheckCircleOutlined />,
        tooltip: 'Tổng số lượt cắt khả dụng còn lại trên các đại lý (DealerCutQuota)',
      },
      {
        key: 'shareViews',
        label: t('cards.shareViews'),
        value: data?.shareStats?.totalPreviews,
        accentColor: '#2563EB',
        icon: <FileTextOutlined />,
      },
      {
        key: 'shareDownloads',
        label: t('cards.shareDownloads'),
        value: data?.shareStats?.totalDownloads,
        accentColor: '#2563EB',
        icon: <FileTextOutlined />,
      }
    )
  } else {
    cards.push(
      {
        key: 'totalCutJobs',
        label: t('cards.totalCutJobs'),
        value: data?.totalCutJobs,
        accentColor: '#7C3AED',
        icon: <ScissorOutlined />,
        tooltip: 'Tổng số lệnh cắt thuộc phạm vi đại lý qua API V2',
      },
      {
        key: 'svgOpenEvents',
        label: t('cards.svgOpenEvents'),
        value: null,
        accentColor: '#475569',
        icon: <FileTextOutlined />,
        tooltip: t('missingApiTooltip'),
      }
    )
  }

  return (
    <Row gutter={[12, 12]}>
      {cards.map(card => {
        const isMissing = card.value === null || card.value === undefined
        return (
          <Col key={card.key} xs={24} sm={12} md={8} lg={6}>
            <Card
              size="small"
              style={{
                background: '#FFFFFF',
                borderColor: '#E5E7EB',
                borderRadius: 8,
                height: '100%',
              }}
              styles={{ body: { padding: '14px 16px' } }}
            >
              {loading ? (
                <Skeleton active paragraph={{ rows: 1 }} title={{ width: '60%' }} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      color: '#475569',
                      fontSize: 12.5,
                      fontWeight: 500,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: card.accentColor }}>{card.icon}</span>
                      <span>{card.label}</span>
                    </span>
                    {card.tooltip && (
                      <Tooltip title={card.tooltip}>
                        <InfoCircleOutlined style={{ color: '#94A3B8', fontSize: 12 }} />
                      </Tooltip>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: isMissing ? 14 : 24,
                      fontWeight: isMissing ? 500 : 700,
                      color: isMissing ? '#475569' : '#111827',
                      fontFamily: isMissing
                        ? "'IBM Plex Sans', sans-serif"
                        : "'IBM Plex Mono', monospace",
                      lineHeight: 1.3,
                    }}
                  >
                    {isMissing ? t('noData') : Number(card.value).toLocaleString('vi-VN')}
                  </div>
                </div>
              )}
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}
