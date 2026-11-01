import React from 'react'
import { Table, Tag, Typography, Button, Space, Tooltip, Empty } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import {
  EyeOutlined,
  StopOutlined,
  CrownOutlined,
  UsergroupAddOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { AdminShareItem } from '@/types/adminShare'

const { Text } = Typography

interface AdminShareTableProps {
  data: AdminShareItem[]
  loading: boolean
  total: number
  page: number
  pageSize: number
  showShareTypeColumn?: boolean
  onPageChange: (page: number, pageSize: number) => void
  onSortChange: (sortBy: string, sortDir: 'asc' | 'desc') => void
  onViewDetail: (item: AdminShareItem) => void
  onRevoke: (item: AdminShareItem) => void
}

export const AdminShareTable: React.FC<AdminShareTableProps> = ({
  data,
  loading,
  total,
  page,
  pageSize,
  showShareTypeColumn = true,
  onPageChange,
  onSortChange,
  onViewDetail,
  onRevoke,
}) => {
  const { t } = useTranslation('shares')

  const columns: ColumnsType<AdminShareItem> = [
    {
      title: t('columns.stt'),
      key: 'stt',
      width: 50,
      align: 'center',
      render: (_val, _rec, index) => (page - 1) * pageSize + index + 1,
    },
    ...(showShareTypeColumn
      ? [
          {
            title: t('columns.shareType'),
            dataIndex: 'shareType',
            key: 'shareType',
            width: 145,
            render: (type: string) => {
              if (type === 'ADMIN_TO_CLIENT') {
                return (
                  <Tag color="blue" icon={<CrownOutlined />} style={{ borderRadius: 4, fontWeight: 500 }}>
                    {t('shareType.adminToClient')}
                  </Tag>
                )
              }
              return (
                <Tag color="purple" icon={<UsergroupAddOutlined />} style={{ borderRadius: 4, fontWeight: 500 }}>
                  {t('shareType.clientToClient')}
                </Tag>
              )
            },
          },
        ]
      : []),
    {
      title: t('columns.shareId'),
      dataIndex: 'shareId',
      key: 'shareId',
      width: 145,
      render: (code: string) => (
        <Text copyable code style={{ fontSize: 12.5, fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>
          {code}
        </Text>
      ),
    },
    {
      title: t('columns.fileName'),
      dataIndex: 'fileName',
      key: 'fileName',
      width: 190,
      ellipsis: true,
      render: (fileName: string) => (
        <Tooltip title={fileName} placement="topLeft">
          <span style={{ fontWeight: 500, color: '#0F172A' }}>{fileName}</span>
        </Tooltip>
      ),
    },
    {
      title: t('columns.fileId'),
      dataIndex: 'fileId',
      key: 'fileId',
      width: 70,
      align: 'center',
      render: (fileId: number) => (
        <Tag style={{ margin: 0, fontFamily: "'IBM Plex Mono', monospace" }}>#{fileId}</Tag>
      ),
    },
    {
      title: t('columns.status'),
      dataIndex: 'status',
      key: 'status',
      width: 115,
      align: 'center',
      render: (status: string) => {
        if (status === 'ACTIVE') {
          return (
            <Tag color="success" icon={<CheckCircleOutlined />} style={{ borderRadius: 4 }}>
              {t('status.active')}
            </Tag>
          )
        }
        if (status === 'REVOKED') {
          return (
            <Tag color="error" icon={<StopOutlined />} style={{ borderRadius: 4 }}>
              {t('status.revoked')}
            </Tag>
          )
        }
        return (
          <Tag color="default" icon={<ClockCircleOutlined />} style={{ borderRadius: 4 }}>
            {t('status.expired')}
          </Tag>
        )
      },
    },
    {
      title: t('columns.sharedBy'),
      key: 'sharedBy',
      width: 125,
      ellipsis: true,
      render: (_val, record) => {
        const name = record.sharedBy?.fullName || record.sharedBy?.username || record.ownerClientId || '-'
        return (
          <Tooltip title={name} placement="topLeft">
            <span style={{ color: '#334155' }}>{name}</span>
          </Tooltip>
        )
      },
    },
    {
      title: t('columns.recipient'),
      key: 'recipient',
      width: 125,
      ellipsis: true,
      render: (_val, record) => {
        if (record.shareType === 'ADMIN_TO_CLIENT') {
          const recName = record.recipient?.fullName || record.recipient?.username || '-'
          return (
            <Tooltip title={recName} placement="topLeft">
              <span>{recName}</span>
            </Tooltip>
          )
        }
        const c2cName = record.recipient?.fullName || record.recipient?.username
        return (
          <span style={{ color: c2cName ? undefined : '#94A3B8' }}>
            {c2cName || t('receivers.multipleOrGuest')}
          </span>
        )
      },
    },
    {
      title: t('columns.dealer'),
      key: 'dealer',
      width: 125,
      ellipsis: true,
      render: (_val, record) => {
        const dealer = record.sharedBy?.dealerName || record.recipient?.dealerName || '-'
        return (
          <Tooltip title={dealer} placement="topLeft">
            <span>{dealer}</span>
          </Tooltip>
        )
      },
    },
    {
      title: t('columns.createdAt'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 135,
      sorter: true,
      render: (date: string) =>
        date ? (
          <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: '#475569' }}>
            {dayjs(date).format('DD/MM/YYYY HH:mm')}
          </span>
        ) : (
          '-'
        ),
    },
    {
      title: t('columns.views'),
      dataIndex: 'previewCount',
      key: 'previewCount',
      width: 75,
      align: 'right',
      sorter: true,
      render: (cnt: number) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
          {cnt?.toLocaleString() ?? 0}
        </span>
      ),
    },
    {
      title: t('columns.downloads'),
      dataIndex: 'downloadCount',
      key: 'downloadCount',
      width: 75,
      align: 'right',
      sorter: true,
      render: (cnt: number) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
          {cnt?.toLocaleString() ?? 0}
        </span>
      ),
    },
    {
      title: t('columns.lastAccess'),
      dataIndex: 'lastAccessedAt',
      key: 'lastAccessedAt',
      width: 135,
      render: (date: string) =>
        date ? (
          <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: '#475569' }}>
            {dayjs(date).format('DD/MM/YYYY HH:mm')}
          </span>
        ) : (
          <span style={{ color: '#94A3B8' }}>-</span>
        ),
    },
    {
      title: t('columns.actions'),
      key: 'actions',
      width: 85,
      align: 'center',
      render: (_val, record) => (
        <Space size={4}>
          <Tooltip title={t('actions.detail')}>
            <Button
              type="text"
              icon={<EyeOutlined style={{ color: '#2563EB' }} />}
              size="small"
              onClick={() => onViewDetail(record)}
            />
          </Tooltip>
          {record.status === 'ACTIVE' && (
            <Tooltip title={t('actions.revoke')}>
              <Button
                type="text"
                danger
                icon={<StopOutlined />}
                size="small"
                onClick={() => onRevoke(record)}
              />
            </Tooltip>
          )}
        </Space>
      ),
    },
  ]

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: any,
    sorter: any
  ) => {
    if (
      pagination.current &&
      pagination.pageSize &&
      (pagination.current !== page || pagination.pageSize !== pageSize)
    ) {
      onPageChange(pagination.current, pagination.pageSize)
    }

    if (sorter && sorter.field) {
      const field = sorter.field as string
      const dir = sorter.order === 'ascend' ? 'asc' : 'desc'
      onSortChange(field, dir)
    }
  }

  return (
    <Table
      columns={columns}
      dataSource={data}
      rowKey="uid"
      loading={loading}
      tableLayout="fixed"
      scroll={{ x: 1400 }}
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
  )
}
