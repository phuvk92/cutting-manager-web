import React, { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Col,
  DatePicker,
  Input,
  Row,
  Select,
  Space,
  Tooltip,
} from 'antd'
import {
  ClearOutlined,
  DownloadOutlined,
  FilterOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { useTranslation } from 'react-i18next'
import {
  ActivityFilterState,
  ActivityScope,
  DatePresetKey,
} from '@/types/activityHistory'
import { Dealer } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { getDateRangeForPreset } from '@/utils/activityTime'

const { RangePicker } = DatePicker

export interface ActivityFiltersProps {
  scope: ActivityScope
  filter: ActivityFilterState
  loading?: boolean
  exporting?: boolean
  hideDealerFilter?: boolean
  showMethodFilter?: boolean
  showStatusFilter?: boolean
  showTxTypeFilter?: boolean
  showShareActionFilter?: boolean
  showExport?: boolean
  onApply: (next: ActivityFilterState) => void
  onReset: () => void
  onRefresh: () => void
  onExport?: () => void
}

export const ActivityFilters: React.FC<ActivityFiltersProps> = ({
  scope,
  filter,
  loading = false,
  exporting = false,
  hideDealerFilter = false,
  showMethodFilter = false,
  showStatusFilter = false,
  showTxTypeFilter = false,
  showShareActionFilter = false,
  showExport = true,
  onApply,
  onReset,
  onRefresh,
  onExport,
}) => {
  const { t } = useTranslation('activityHistory')
  const isAdmin = scope.role === 'ADMIN'
  const [draft, setDraft] = useState<ActivityFilterState>(filter)
  const [dealers, setDealers] = useState<Dealer[]>([])

  useEffect(() => {
    setDraft(filter)
  }, [filter])

  useEffect(() => {
    if (!isAdmin || hideDealerFilter) return
    const controller = new AbortController()
    activityHistoryService
      .getDealersForFilter(scope, controller.signal)
      .then(list => setDealers(list || []))
      .catch(() => {})
    return () => controller.abort()
  }, [isAdmin, hideDealerFilter, scope])

  const handlePresetChange = (preset: DatePresetKey) => {
    if (preset === 'custom') {
      setDraft(prev => ({ ...prev, datePreset: 'custom' }))
      return
    }
    const range = getDateRangeForPreset(preset)
    const next: ActivityFilterState = {
      ...draft,
      datePreset: preset,
      from: range.from,
      to: range.to,
    }
    setDraft(next)
    onApply(next)
  }

  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (!dates || !dates[0] || !dates[1]) {
      setDraft(prev => ({ ...prev, datePreset: 'all', from: undefined, to: undefined }))
      return
    }
    const next: ActivityFilterState = {
      ...draft,
      datePreset: 'custom',
      from: dates[0].startOf('day').format('YYYY-MM-DDTHH:mm:ss'),
      to: dates[1].endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
    }
    setDraft(next)
  }

  const rangeValue: [Dayjs, Dayjs] | null =
    draft.from && draft.to ? [dayjs(draft.from), dayjs(draft.to)] : null

  return (
    <Card
      size="small"
      style={{
        background: '#FFFFFF',
        borderColor: '#E5E7EB',
        borderRadius: 8,
      }}
      styles={{ body: { padding: 14 } }}
    >
      <Row gutter={[10, 10]} align="middle">
        <Col xs={24} sm={12} md={6} lg={5}>
          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#475569' }} />}
            placeholder={t('filters.searchPlaceholder')}
            value={draft.keyword ?? ''}
            onChange={e => setDraft(prev => ({ ...prev, keyword: e.target.value }))}
            onPressEnter={() => onApply(draft)}
          />
        </Col>

        <Col xs={24} sm={12} md={5} lg={4}>
          <Input
            allowClear
            placeholder={t('filters.userPlaceholder')}
            value={draft.username ?? ''}
            onChange={e => setDraft(prev => ({ ...prev, username: e.target.value }))}
            onPressEnter={() => onApply(draft)}
          />
        </Col>

        {isAdmin && !hideDealerFilter && (
          <Col xs={24} sm={12} md={6} lg={5}>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder={t('filters.dealerPlaceholder')}
              style={{ width: '100%' }}
              value={draft.dealerId}
              onChange={val => setDraft(prev => ({ ...prev, dealerId: val }))}
              options={dealers.map(d => ({
                value: d.id,
                label: `${d.name}${d.code ? ` (${d.code})` : ''}`,
              }))}
            />
          </Col>
        )}

        <Col xs={24} sm={12} md={5} lg={4}>
          <Select
            style={{ width: '100%' }}
            value={draft.datePreset}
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
        </Col>

        <Col xs={24} sm={12} md={6} lg={6}>
          <RangePicker
            style={{ width: '100%' }}
            value={rangeValue}
            onChange={handleRangeChange}
            format="DD/MM/YYYY"
            placeholder={['Từ ngày', 'Đến ngày']}
          />
        </Col>

        {showMethodFilter && (
          <Col xs={12} sm={6} md={4} lg={3}>
            <Select
              allowClear
              placeholder={t('filters.methodPlaceholder')}
              style={{ width: '100%' }}
              value={draft.httpMethod}
              onChange={val => setDraft(prev => ({ ...prev, httpMethod: val }))}
              options={['GET', 'POST', 'PUT', 'DELETE'].map(m => ({ value: m, label: m }))}
            />
          </Col>
        )}

        {showStatusFilter && (
          <Col xs={12} sm={6} md={4} lg={3}>
            <Select
              allowClear
              placeholder={t('filters.statusPlaceholder')}
              style={{ width: '100%' }}
              value={draft.status}
              onChange={val => setDraft(prev => ({ ...prev, status: val }))}
              options={[
                { value: 'SUCCESS', label: t('filters.statusSuccess') },
                { value: 'FAIL', label: t('filters.statusFail') },
              ]}
            />
          </Col>
        )}

        {showTxTypeFilter && (
          <Col xs={12} sm={8} md={5} lg={4}>
            <Select
              allowClear
              placeholder={t('filters.txTypePlaceholder')}
              style={{ width: '100%' }}
              value={draft.transactionType}
              onChange={val => setDraft(prev => ({ ...prev, transactionType: val }))}
              options={[
                { value: 'ALLOCATE', label: t('filters.txTypes.ALLOCATE') },
                { value: 'CONSUME', label: t('filters.txTypes.CONSUME') },
                { value: 'REFUND', label: t('filters.txTypes.REFUND') },
                { value: 'ADJUST', label: t('filters.txTypes.ADJUST') },
              ]}
            />
          </Col>
        )}

        {showShareActionFilter && (
          <Col xs={12} sm={8} md={5} lg={4}>
            <Select
              allowClear
              placeholder={t('filters.shareActionPlaceholder')}
              style={{ width: '100%' }}
              value={draft.shareAction}
              onChange={val => setDraft(prev => ({ ...prev, shareAction: val }))}
              options={[
                { value: 'PREVIEW', label: 'Preview SVG' },
                { value: 'DOWNLOAD', label: 'Download SVG' },
                { value: 'CREATE', label: 'Tạo chia sẻ' },
                { value: 'VERIFY', label: 'Xác thực chia sẻ' },
                { value: 'REVOKE', label: 'Thu hồi chia sẻ' },
              ]}
            />
          </Col>
        )}

        <Col flex="auto" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Space wrap size={8}>
            <Button
              type="primary"
              icon={<FilterOutlined />}
              loading={loading}
              onClick={() => onApply(draft)}
              style={{ background: '#2563EB', borderColor: '#2563EB' }}
            >
              {t('filters.apply')}
            </Button>
            <Button
              icon={<ClearOutlined />}
              disabled={loading}
              onClick={onReset}
            >
              {t('filters.reset')}
            </Button>
            <Tooltip title={t('filters.refresh')}>
              <Button
                icon={<ReloadOutlined />}
                loading={loading}
                onClick={onRefresh}
              />
            </Tooltip>
            {showExport && onExport && (
              <Button
                icon={<DownloadOutlined />}
                loading={exporting}
                onClick={onExport}
                style={{ borderColor: '#2563EB', color: '#2563EB' }}
              >
                {t('filters.exportCsv')}
              </Button>
            )}
          </Space>
        </Col>
      </Row>
    </Card>
  )
}
