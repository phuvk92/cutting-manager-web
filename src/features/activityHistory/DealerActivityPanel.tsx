import React, { useEffect, useState } from 'react'
import { Alert, Button, Card, Col, Row, Space, Tabs, message } from 'antd'
import {
  DesktopOutlined,
  DownloadOutlined,
  FileImageOutlined,
  HistoryOutlined,
  PictureOutlined,
  ScissorOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import {
  ActivityOverviewData,
  ActivityScope,
  DealerCutQuotaRecord,
} from '@/types/activityHistory'
import { Dealer } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import { extractErrorMessage } from '@/utils/error'
import { ActivityHistoryTable } from './ActivityHistoryTable'
import { CreditTransactionTable } from './CreditTransactionTable'
import { SvgAccessHistoryTable } from './SvgAccessHistoryTable'
import { LoginDeviceActivityTable } from './LoginDeviceActivityTable'
import { DealerLogoHistoryTable } from './DealerLogoHistoryTable'

interface DealerActivityPanelProps {
  scope: ActivityScope
  dealer: Dealer
}

export const DealerActivityPanel: React.FC<DealerActivityPanelProps> = ({
  scope,
  dealer,
}) => {
  const { t } = useTranslation('activityHistory')
  const [overview, setOverview] = useState<ActivityOverviewData | null>(null)
  const [dealerQuota, setDealerQuota] = useState<DealerCutQuotaRecord | null>(null)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (scope.role !== 'ADMIN') return
    const controller = new AbortController()
    setError(null)

    Promise.all([
      activityHistoryService.getOverview(scope, { dealerId: dealer.id }, controller.signal),
      activityHistoryService
        .getDealerCutQuota(scope, dealer.id, controller.signal)
        .catch(() => null),
    ])
      .then(([ov, dq]) => {
        setOverview(ov)
        setDealerQuota(dq)
      })
      .catch(err => {
        if (!axios.isCancel(err)) setError(extractErrorMessage(err))
      })

    return () => controller.abort()
  }, [scope, dealer.id, reloadTick])

  if (scope.role !== 'ADMIN') return null

  const handleExportDealerAudit = async () => {
    setExporting(true)
    try {
      await activityExportService.exportAuditV2ServerCsv(scope, { dealerId: dealer.id })
      message.success(`Đã xuất báo cáo Audit V2 của đại lý ${dealer.name}`)
    } catch (err) {
      message.error(extractErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const tabItems = [
    {
      key: 'all',
      label: (
        <Space size={6}>
          <HistoryOutlined />
          <span>{t('tabs.all')}</span>
        </Space>
      ),
      children: (
        <ActivityHistoryTable
          scope={scope}
          initialDealerId={dealer.id}
          hideDealerFilter
        />
      ),
    },
    {
      key: 'transactions',
      label: (
        <Space size={6}>
          <ScissorOutlined />
          <span>{t('tabs.transactions')}</span>
        </Space>
      ),
      children: (
        <CreditTransactionTable
          scope={scope}
          initialDealerId={dealer.id}
          hideDealerFilter
        />
      ),
    },
    {
      key: 'svg',
      label: (
        <Space size={6}>
          <FileImageOutlined />
          <span>{t('tabs.svg')}</span>
        </Space>
      ),
      children: (
        <SvgAccessHistoryTable
          scope={scope}
          initialDealerId={dealer.id}
          hideDealerFilter
        />
      ),
    },
    {
      key: 'logins',
      label: (
        <Space size={6}>
          <DesktopOutlined />
          <span>{t('tabs.logins')}</span>
        </Space>
      ),
      children: (
        <LoginDeviceActivityTable
          scope={scope}
          initialDealerId={dealer.id}
          hideDealerFilter
        />
      ),
    },
    {
      key: 'logo',
      label: (
        <Space size={6}>
          <PictureOutlined />
          <span>{t('tabs.logo')}</span>
        </Space>
      ),
      children: (
        <DealerLogoHistoryTable
          scope={scope}
          initialDealerId={dealer.id}
          hideDealerFilter
        />
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => setReloadTick(x => x + 1)}>
              {t('retry')}
            </Button>
          }
        />
      )}

      <Row gutter={[10, 10]}>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>User thuộc đại lý</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#2563EB', fontFamily: "'IBM Plex Mono', monospace" }}>
              {overview?.totalUsers !== null && overview?.totalUsers !== undefined
                ? overview.totalUsers.toLocaleString('vi-VN')
                : t('noData')}
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>Bản SVG V2 đã lưu</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#2563EB', fontFamily: "'IBM Plex Mono', monospace" }}>
              {overview?.v2SavedFilesCount !== null && overview?.v2SavedFilesCount !== undefined
                ? overview.v2SavedFilesCount.toLocaleString('vi-VN')
                : t('noData')}
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>Lượt cắt đã tiêu thụ</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#D97706', fontFamily: "'IBM Plex Mono', monospace" }}>
              {dealerQuota
                ? dealerQuota.consumedCuts.toLocaleString('vi-VN')
                : overview?.cutQuotaStats?.totalConsumedCuts !== undefined
                  ? overview.cutQuotaStats.totalConsumedCuts.toLocaleString('vi-VN')
                  : t('noData')}
            </div>
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small" style={{ background: '#F8FAFC', borderColor: '#E5E7EB' }}>
            <div style={{ fontSize: 12, color: '#475569' }}>Lượt cắt còn lại</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#16A34A', fontFamily: "'IBM Plex Mono', monospace" }}>
              {dealerQuota
                ? dealerQuota.remainingCuts.toLocaleString('vi-VN')
                : overview?.cutQuotaStats?.totalRemainingCuts !== undefined
                  ? overview.cutQuotaStats.totalRemainingCuts.toLocaleString('vi-VN')
                  : t('noData')}
            </div>
          </Card>
        </Col>
      </Row>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          icon={<DownloadOutlined />}
          loading={exporting}
          onClick={handleExportDealerAudit}
          style={{ borderColor: '#2563EB', color: '#2563EB' }}
        >
          {t('dealerDetail.exportDealerCsv')}
        </Button>
      </div>

      <Tabs items={tabItems} size="small" />
    </div>
  )
}
