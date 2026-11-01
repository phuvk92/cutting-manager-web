import React, { useEffect, useState } from 'react'
import { Card, Form, Row, Col, Input, Select, DatePicker, Button, Space } from 'antd'
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { dealerService } from '@/services/dealers/dealerService'
import { Dealer } from '@/types/dealer'

const { RangePicker } = DatePicker

export interface AdminShareFilterValues {
  keyword?: string
  shareType?: string
  status?: string
  dealerId?: number
  dateRange?: [string, string] | null
}

interface AdminShareFilterBarProps {
  values: AdminShareFilterValues
  showShareTypeFilter?: boolean
  loading?: boolean
  onFilter: (values: AdminShareFilterValues) => void
  onReset: () => void
}

export const AdminShareFilterBar: React.FC<AdminShareFilterBarProps> = ({
  values,
  showShareTypeFilter = true,
  loading = false,
  onFilter,
  onReset,
}) => {
  const { t } = useTranslation('shares')
  const [form] = Form.useForm()
  const [dealers, setDealers] = useState<Dealer[]>([])

  useEffect(() => {
    let mounted = true
    dealerService
      .getAllDealers()
      .then((data) => {
        if (mounted) setDealers(data)
      })
      .catch((err) => console.warn('Failed to load dealers for filter', err))
    return () => {
      mounted = false
    }
  }, [])

  // Sync external values to form
  useEffect(() => {
    form.setFieldsValue({
      keyword: values.keyword,
      shareType: values.shareType || 'ALL',
      status: values.status || 'ALL',
      dealerId: values.dealerId ?? 0,
      dateRange:
        values.dateRange && values.dateRange[0] && values.dateRange[1]
          ? [dayjs(values.dateRange[0]), dayjs(values.dateRange[1])]
          : undefined,
    })
  }, [values, form])

  const handleFinish = (formValues: any) => {
    const nextValues: AdminShareFilterValues = {
      keyword: formValues.keyword?.trim() || undefined,
      shareType: formValues.shareType === 'ALL' ? undefined : formValues.shareType,
      status: formValues.status === 'ALL' ? undefined : formValues.status,
      dealerId: formValues.dealerId === 0 ? undefined : formValues.dealerId,
      dateRange:
        formValues.dateRange && formValues.dateRange[0] && formValues.dateRange[1]
          ? [
              formValues.dateRange[0].startOf('day').toISOString(),
              formValues.dateRange[1].endOf('day').toISOString(),
            ]
          : null,
    }
    onFilter(nextValues)
  }

  const handleReset = () => {
    form.resetFields()
    form.setFieldsValue({
      shareType: 'ALL',
      status: 'ALL',
      dealerId: 0,
    })
    onReset()
  }

  return (
    <Card
      size="small"
      bordered
      style={{
        borderRadius: 8,
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        marginBottom: 16,
      }}
      styles={{ body: { padding: '14px 16px' } }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          shareType: 'ALL',
          status: 'ALL',
          dealerId: 0,
        }}
      >
        <Row gutter={[12, 10]} align="bottom">
          {/* 1. Keyword search */}
          <Col xs={24} sm={12} md={showShareTypeFilter ? 6 : 7} lg={showShareTypeFilter ? 5 : 6}>
            <Form.Item
              label={
                <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                  {t('filters.keyword')}
                </span>
              }
              name="keyword"
              style={{ marginBottom: 0 }}
            >
              <Input
                placeholder={t('filters.keywordPlaceholder')}
                prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
                allowClear
                style={{ borderRadius: 6, height: 34 }}
              />
            </Form.Item>
          </Col>

          {/* 2. Share Type (optional) */}
          {showShareTypeFilter && (
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Item
                label={
                  <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                    {t('filters.shareType')}
                  </span>
                }
                name="shareType"
                style={{ marginBottom: 0 }}
              >
                <Select
                  style={{ width: '100%', height: 34 }}
                  options={[
                    { value: 'ALL', label: t('filters.allShareTypes') },
                    { value: 'ADMIN_TO_CLIENT', label: t('shareType.adminToClient') },
                    { value: 'CLIENT_TO_CLIENT', label: t('shareType.clientToClient') },
                  ]}
                />
              </Form.Item>
            </Col>
          )}

          {/* 3. Status */}
          <Col xs={12} sm={6} md={4} lg={3}>
            <Form.Item
              label={
                <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                  {t('filters.status')}
                </span>
              }
              name="status"
              style={{ marginBottom: 0 }}
            >
              <Select
                style={{ width: '100%', height: 34 }}
                options={[
                  { value: 'ALL', label: t('filters.allStatus') },
                  { value: 'ACTIVE', label: t('filters.active') },
                  { value: 'REVOKED', label: t('filters.revoked') },
                  { value: 'EXPIRED', label: t('filters.expired') },
                ]}
              />
            </Form.Item>
          </Col>

          {/* 4. Dealer */}
          <Col xs={24} sm={12} md={showShareTypeFilter ? 5 : 6} lg={4}>
            <Form.Item
              label={
                <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                  {t('filters.dealer')}
                </span>
              }
              name="dealerId"
              style={{ marginBottom: 0 }}
            >
              <Select
                style={{ width: '100%', height: 34 }}
                showSearch
                optionFilterProp="label"
                options={[
                  { value: 0, label: t('filters.allDealers') },
                  ...dealers.map((d) => ({ value: d.id, label: d.name })),
                ]}
              />
            </Form.Item>
          </Col>

          {/* 5. Date Range */}
          <Col xs={24} sm={12} md={5} lg={5}>
            <Form.Item
              label={
                <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                  {t('filters.dateRange')}
                </span>
              }
              name="dateRange"
              style={{ marginBottom: 0 }}
            >
              <RangePicker
                style={{ width: '100%', height: 34, borderRadius: 6 }}
                format="DD/MM/YYYY"
                placeholder={[t('filters.startDate'), t('filters.endDate')]}
                presets={[
                  {
                    label: t('filters.today'),
                    value: [dayjs().startOf('day'), dayjs().endOf('day')],
                  },
                  {
                    label: t('filters.last7Days'),
                    value: [dayjs().subtract(7, 'day').startOf('day'), dayjs().endOf('day')],
                  },
                  {
                    label: t('filters.last30Days'),
                    value: [dayjs().subtract(30, 'day').startOf('day'), dayjs().endOf('day')],
                  },
                ]}
              />
            </Form.Item>
          </Col>

          {/* 6. Buttons */}
          <Col xs={24} sm={12} md={4} lg={showShareTypeFilter ? 4 : 4} style={{ display: 'flex', alignItems: 'flex-end' }}>
            <Form.Item style={{ marginBottom: 0, width: '100%' }}>
              <Space wrap size={8} style={{ width: '100%' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SearchOutlined />}
                  loading={loading}
                  style={{ borderRadius: 6, height: 34, background: '#7C3AED' }}
                >
                  {t('filters.search')}
                </Button>
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleReset}
                  disabled={loading}
                  style={{ borderRadius: 6, height: 34 }}
                >
                  {t('filters.reset')}
                </Button>
              </Space>
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  )
}
