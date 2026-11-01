import React from 'react'
import { Row, Col, Card, Spin } from 'antd'
import {
  ShareAltOutlined,
  CrownOutlined,
  UsergroupAddOutlined,
  CheckCircleOutlined,
  StopOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  DownloadOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AdminShareStats } from '@/types/adminShare'

interface AdminShareStatsCardsProps {
  stats: AdminShareStats | null
  loading: boolean
}

export const AdminShareStatsCards: React.FC<AdminShareStatsCardsProps> = ({ stats, loading }) => {
  const { t } = useTranslation('shares')

  const items = [
    {
      title: t('stats.totalShares'),
      value: stats?.totalShares ?? 0,
      icon: <ShareAltOutlined style={{ fontSize: 16, color: '#6366F1' }} />,
      bg: '#EEF2FF',
      border: '#E0E7FF',
    },
    {
      title: t('stats.adminShares'),
      value: stats?.adminShares ?? 0,
      icon: <CrownOutlined style={{ fontSize: 16, color: '#2563EB' }} />,
      bg: '#EFF6FF',
      border: '#DBEAFE',
    },
    {
      title: t('stats.clientShares'),
      value: stats?.clientShares ?? 0,
      icon: <UsergroupAddOutlined style={{ fontSize: 16, color: '#7C3AED' }} />,
      bg: '#F5F3FF',
      border: '#EDE9FE',
    },
    {
      title: t('stats.activeShares'),
      value: stats?.activeShares ?? 0,
      icon: <CheckCircleOutlined style={{ fontSize: 16, color: '#059669' }} />,
      bg: '#ECFDF5',
      border: '#D1FAE5',
    },
    {
      title: t('stats.revokedShares'),
      value: stats?.revokedShares ?? 0,
      icon: <StopOutlined style={{ fontSize: 16, color: '#DC2626' }} />,
      bg: '#FEF2F2',
      border: '#FEE2E2',
    },
    {
      title: t('stats.expiredShares'),
      value: stats?.expiredShares ?? 0,
      icon: <ClockCircleOutlined style={{ fontSize: 16, color: '#D97706' }} />,
      bg: '#FFFBEB',
      border: '#FEF3C7',
    },
    {
      title: t('stats.totalPreviews'),
      value: stats?.totalPreviews ?? 0,
      icon: <EyeOutlined style={{ fontSize: 16, color: '#0284C7' }} />,
      bg: '#F0F9FF',
      border: '#E0F2FE',
    },
    {
      title: t('stats.totalDownloads'),
      value: stats?.totalDownloads ?? 0,
      icon: <DownloadOutlined style={{ fontSize: 16, color: '#0D9488' }} />,
      bg: '#F0FDFA',
      border: '#CCFBF1',
    },
  ]

  return (
    <Spin spinning={loading}>
      <Row gutter={[12, 12]}>
        {items.map((item, idx) => (
          <Col xs={12} sm={8} md={6} lg={6} xl={3} key={idx}>
            <Card
              size="small"
              bordered
              style={{
                borderRadius: 8,
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                height: '100%',
              }}
              styles={{
                body: {
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  height: '100%',
                },
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: '#64748B',
                    lineHeight: 1.35,
                    minHeight: 32,
                    flex: 1,
                  }}
                >
                  {item.title}
                </div>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    background: item.bg,
                    border: `1px solid ${item.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#1E293B',
                  fontFamily: "'IBM Plex Mono', monospace",
                  lineHeight: 1.2,
                }}
              >
                {item.value.toLocaleString()}
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </Spin>
  )
}
