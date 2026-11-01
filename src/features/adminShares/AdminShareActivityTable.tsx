import React, { useEffect } from 'react'
import { Card, Form, Row, Col, Table, Tag, Typography, Tooltip, Input, Select, DatePicker, Button, Space, Empty } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import {
  SearchOutlined,
  ReloadOutlined,
  CheckOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { AdminShareActivity, AdminShareActivityFilterParams } from '@/types/adminShare'

const { Text } = Typography
const { RangePicker } = DatePicker

interface AdminShareActivityTableProps {
  data: AdminShareActivity[]
  loading: boolean
  total: number
  page: number
  pageSize: number
  filters: AdminShareActivityFilterParams
  onPageChange: (page: number, pageSize: number) => void
  onFilterChange: (filters: AdminShareActivityFilterParams) => void
  onResetFilters: () => void
}

export const AdminShareActivityTable: React.FC<AdminShareActivityTableProps> = ({
  data,
  loading,
  total,
  page,
  pageSize,
  filters,
  onPageChange,
  onFilterChange,
  onResetFilters,
}) => {
  const { t } = useTranslation('shares')
  const [form] = Form.useForm()

  useEffect(() => {
    form.setFieldsValue({
      keyword: filters.keyword,
      action: filters.action || 'ALL',
      result: filters.result || 'ALL',
      dateRange:
        filters.from && filters.to
          ? [dayjs(filters.from), dayjs(filters.to)]
          : undefined,
    })
  }, [filters, form])

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'blue'
      case 'VERIFY':
        return 'cyan'
      case 'PREVIEW':
        return 'green'
      case 'DOWNLOAD':
        return 'purple'
      case 'REVOKE':
        return 'red'
      case 'EXPIRE':
        return 'orange'
      default:
        return 'default'
    }
  }

  const columns: ColumnsType<AdminShareActivity> = [
    {
      title: t('columns.stt'),
      key: 'stt',
      width: 55,
      align: 'center',
      render: (_val, _rec, index) => (page - 1) * pageSize + index + 1,
    },
    {
      title: t('columns.timestamp'),
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 155,
      render: (date: string) =>
        date ? (
          <span style={{ fontSize: 12.5, fontFamily: "'IBM Plex Mono', monospace", color: '#475569' }}>
            {dayjs(date).format('DD/MM/YYYY HH:mm:ss')}
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: t('columns.action'),
      dataIndex: 'action',
      key: 'action',
      width: 130,
      render: (action: string, record) => (
        <Tag color={getActionColor(action)} style={{ borderRadius: 4, fontWeight: 500 }}>
          {record.actionDisplay || t(`actions.${action.toLowerCase()}`, { defaultValue: action })}
        </Tag>
      ),
    },
    {
      title: t('columns.shareId'),
      dataIndex: 'shareId',
      key: 'shareId',
      width: 160,
      render: (code: string) =>
        code ? (
          <Text copyable code style={{ fontSize: 12.5, fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>
            {code}
          </Text>
        ) : (
          <span style={{ color: '#94A3B8' }}>-</span>
        ),
    },
    {
      title: t('columns.fileName'),
      dataIndex: 'fileName',
      key: 'fileName',
      width: 220,
      ellipsis: true,
      render: (fileName: string) => (
        <Tooltip title={fileName} placement="topLeft">
          <span style={{ fontWeight: 500, color: '#0F172A' }}>{fileName || '-'}</span>
        </Tooltip>
      ),
    },
    {
      title: t('columns.actor'),
      key: 'actor',
      width: 150,
      ellipsis: true,
      render: (_val, record) => {
        const actor = record.actorUsername || record.clientSource || record.clientRecipient || '-'
        return (
          <Tooltip title={actor} placement="topLeft">
            <span style={{ color: '#334155' }}>{actor}</span>
          </Tooltip>
        )
      },
    },
    {
      title: t('columns.ip'),
      dataIndex: 'clientIp',
      key: 'clientIp',
      width: 130,
      render: (ip: string) =>
        ip ? (
          <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: '#64748B' }}>{ip}</span>
        ) : (
          <span style={{ color: '#94A3B8' }}>-</span>
        ),
    },
    {
      title: t('columns.result'),
      dataIndex: 'result',
      key: 'result',
      width: 120,
      align: 'center',
      render: (result: string, record) => {
        if (result === 'SUCCESS') {
          return (
            <Tag color="success" icon={<CheckOutlined />} style={{ borderRadius: 4 }}>
              {t('results.SUCCESS')}
            </Tag>
          )
        }
        return (
          <Tooltip title={record.reason} placement="topLeft">
            <Tag color="error" icon={<CloseCircleOutlined />} style={{ borderRadius: 4 }}>
              {t('results.FAILED')}
            </Tag>
          </Tooltip>
        )
      },
    },
    {
      title: t('columns.reason'),
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
      render: (reason: string, record) => {
        const txt = reason || record.details || '-'
        return (
          <Tooltip title={txt} placement="topLeft">
            <span style={{ color: '#64748B', fontSize: 12 }}>{txt}</span>
          </Tooltip>
        )
      },
    },
  ]

  const handleTableChange = (pagination: TablePaginationConfig) => {
    if (
      pagination.current &&
      pagination.pageSize &&
      (pagination.current !== page || pagination.pageSize !== pageSize)
    ) {
      onPageChange(pagination.current, pagination.pageSize)
    }
  }

  const handleFinish = (values: any) => {
    onFilterChange({
      keyword: values.keyword?.trim() || undefined,
      action: values.action === 'ALL' ? undefined : values.action,
      result: values.result === 'ALL' ? undefined : values.result,
      from:
        values.dateRange && values.dateRange[0]
          ? values.dateRange[0].startOf('day').toISOString()
          : undefined,
      to:
        values.dateRange && values.dateRange[1]
          ? values.dateRange[1].endOf('day').toISOString()
          : undefined,
      page: 0,
      size: pageSize,
    })
  }

  const handleReset = () => {
    form.resetFields()
    form.setFieldsValue({ action: 'ALL', result: 'ALL' })
    onResetFilters()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Filters Form */}
      <Card
        size="small"
        bordered
        style={{
          borderRadius: 8,
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
        }}
        styles={{ body: { padding: '14px 16px' } }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          initialValues={{ action: 'ALL', result: 'ALL' }}
        >
          <Row gutter={[12, 10]} align="bottom">
            <Col xs={24} sm={12} md={7} lg={6}>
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

            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Item
                label={
                  <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                    {t('filters.action')}
                  </span>
                }
                name="action"
                style={{ marginBottom: 0 }}
              >
                <Select
                  style={{ width: '100%', height: 34 }}
                  options={[
                    { value: 'ALL', label: t('filters.allActions') },
                    { value: 'CREATE', label: t('actions.create') },
                    { value: 'VERIFY', label: t('actions.verify') },
                    { value: 'PREVIEW', label: t('actions.preview') },
                    { value: 'DOWNLOAD', label: t('actions.download') },
                    { value: 'REVOKE', label: t('actions.revoke') },
                    { value: 'EXPIRE', label: t('actions.expire') },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Item
                label={
                  <span style={{ fontWeight: 500, fontSize: 12.5, color: '#334155' }}>
                    {t('filters.result')}
                  </span>
                }
                name="result"
                style={{ marginBottom: 0 }}
              >
                <Select
                  style={{ width: '100%', height: 34 }}
                  options={[
                    { value: 'ALL', label: t('filters.allResults') },
                    { value: 'SUCCESS', label: t('results.SUCCESS') },
                    { value: 'FAILED', label: t('results.FAILED') },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={5} lg={6}>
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

            <Col xs={24} sm={12} md={4} lg={6} style={{ display: 'flex', alignItems: 'flex-end' }}>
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

      {/* Table */}
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        tableLayout="fixed"
        scroll={{ x: 1250 }}
        locale={{
          emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('drawer.noHistory')} />,
        }}
        pagination={{
          current: page,
          pageSize: pageSize,
          total: total,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (tot) => t('columns.totalItems', { total: tot }),
        }}
        onChange={handleTableChange}
        size="middle"
        bordered
      />
    </div>
  )
}
