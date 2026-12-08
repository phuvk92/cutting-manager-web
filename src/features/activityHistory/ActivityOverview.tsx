import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Card, Col, DatePicker, Row, Select, Space, Tag } from 'antd'
import { ReloadOutlined, ShopOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import dayjs, { Dayjs } from 'dayjs'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import {
  ActivityOverviewData,
  ActivityScope,
  DatePresetKey,
} from '@/types/activityHistory'
import { Dealer } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { getDateRangeForPreset } from '@/utils/activityTime'
import { extractErrorMessage } from '@/utils/error'
import { ActivitySummaryCards } from './ActivitySummaryCards'
import { ActivityAnalytics } from './ActivityAnalytics'
import { ActivityBlockerBanner } from './ActivityPermissionGuard'

const { RangePicker } = DatePicker

interface ActivityOverviewProps {
  scope: ActivityScope
  onSelectUsername?: (username: string) => void
}

export const ActivityOverview: React.FC<ActivityOverviewProps> = ({
  scope,
  onSelectUsername,
}) => {
  const { t } = useTranslation('activityHistory')
  const isAdmin = scope.role === 'ADMIN'

  const [preset, setPreset] = useState<DatePresetKey>('all')
  const [from, setFrom] = useState<string | undefined>(undefined)
  const [to, setTo] = useState<string | undefined>(undefined)
  const [dealerId, setDealerId] = useState<number | undefined>(undefined)
  const [dealers, setDealers] = useState<Dealer[]>([])
  const [data, setData] = useState<ActivityOverviewData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (!isAdmin) return
    const controller = new AbortController()
    activityHistoryService
      .getDealersForFilter(scope, controller.signal)
      .then(list => setDealers(list || []))
      .catch(() => {})
    return () => controller.abort()
  }, [isAdmin, scope])

  const loadOverview = useCallback(
    async (signal?: AbortSignal, forceRefresh = false) => {
      setLoading(true)
      setError(null)
      try {
        const res = await activityHistoryService.getOverview(
          scope,
          { from, to, dealerId: isAdmin ? dealerId : undefined },
          signal,
          forceRefresh
        )
        setData(res)
      } catch (err) {
        if (!axios.isCancel(err)) {
          setError(extractErrorMessage(err))
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false)
        }
      }
    },
    [scope, isAdmin, from, to, dealerId]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadOverview(controller.signal, refreshTick > 0)
    return () => controller.abort()
  }, [loadOverview, refreshTick])

  const handlePresetChange = (next: DatePresetKey) => {
    setPreset(next)
    if (next === 'custom') return
    const range = getDateRangeForPreset(next)
    setFrom(range.from)
    setTo(range.to)
  }

  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (!dates || !dates[0] || !dates[1]) {
      setPreset('all')
      setFrom(undefined)
      setTo(undefined)
      return
    }
    setPreset('custom')
    setFrom(dates[0].startOf('day').format('YYYY-MM-DDTHH:mm:ss'))
    setTo(dates[1].endOf('day').format('YYYY-MM-DDTHH:mm:ss'))
  }

  const rangeValue: [Dayjs, Dayjs] | null = from && to ? [dayjs(from), dayjs(to)] : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Card
        size="small"
        style={{ background: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 8 }}
        styles={{ body: { padding: 14 } }}
      >
        <Row gutter={[12, 10]} align="middle" justify="space-between">
          <Col>
            <Space wrap>
              {isAdmin ? (
                <Tag color="blue" style={{ fontSize: 12.5, padding: '3px 10px' }}>
                  {t('globalScopeBadge')}
                </Tag>
              ) : (
                <Tag color="purple" icon={<ShopOutlined />} style={{ fontSize: 12.5, padding: '3px 10px' }}>
                  {t('dealerScopeBadge', {
                    name: data?.dealerName || scope.dealerName || scope.username,
                  })}
                </Tag>
              )}
              <Select
                style={{ width: 175 }}
                value={preset}
                onChange={val => handlePresetChange(val as DatePresetKey)}
                options={[
                  { value: 'all', label: t('filters.presets.all') },
                  { value: 'today', label: t('filters.presets.today') },
                  { value: 'yesterday', label: t('filters.presets.yesterday') },
                  { value: 'last7days', label: t('filters.presets.last7days') },
                  { value: 'last30days', label: t('filters.presets.last30days') },
                  { value: 'thisMonth', label: t('filters.presets.thisMonth') },
                  { value: 'lastMonth', label: t('filters.presets.lastMonth') },
                  { value: 'custom', label: t('filters.presets.custom') },
                ]}
              />
              <RangePicker
                value={rangeValue}
                onChange={handleRangeChange}
                format="DD/MM/YYYY"
                placeholder={['Từ ngày', 'Đến ngày']}
              />
              {isAdmin && (
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder={t('filters.dealerPlaceholder')}
                  style={{ width: 220 }}
                  value={dealerId}
                  onChange={val => setDealerId(val)}
                  options={dealers.map(d => ({
                    value: d.id,
                    label: `${d.name}${d.code ? ` (${d.code})` : ''}`,
                  }))}
                />
              )}
            </Space>
          </Col>
          <Col>
            <Button
              icon={<ReloadOutlined />}
              loading={loading}
              onClick={() => setRefreshTick(x => x + 1)}
            >
              {t('filters.refresh')}
            </Button>
          </Col>
        </Row>
      </Card>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => setRefreshTick(x => x + 1)}>
              {t('retry')}
            </Button>
          }
        />
      )}

      {data?.partialErrors && data.partialErrors.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="Một số API thống kê từ Backend trả về lỗi"
          description={data.partialErrors.join(' · ')}
          action={
            <Button size="small" onClick={() => setRefreshTick(x => x + 1)}>
              {t('retry')}
            </Button>
          }
        />
      )}

      <ActivitySummaryCards data={data} loading={loading} isAdmin={isAdmin} />

      <ActivityAnalytics data={data} loading={loading} isAdmin={isAdmin} onSelectUsername={onSelectUsername} />

      <ActivityBlockerBanner role={scope.role} />
    </div>
  )
}
