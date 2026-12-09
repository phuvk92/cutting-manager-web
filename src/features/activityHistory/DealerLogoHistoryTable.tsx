import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Empty, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ReloadOutlined } from '@ant-design/icons'
import axios from 'axios'
import { ActivityScope } from '@/types/activityHistory'
import { Dealer, DealerLogoEvent } from '@/types/dealer'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { formatVietnamDateTime } from '@/utils/activityTime'
import { formatBytes } from '@/utils/formatters'
import { extractErrorMessage } from '@/utils/error'

const { Text } = Typography

interface DealerLogoHistoryTableProps {
  scope: ActivityScope
  initialDealerId?: number
  hideDealerFilter?: boolean
}

function renderLogoAction(action: string) {
  switch (action) {
    case 'DEALER_LOGO_CREATED':
      return <Tag color="green">Tải lên Logo mới</Tag>
    case 'DEALER_LOGO_UPDATED':
      return <Tag color="blue">Cập nhật Logo</Tag>
    case 'DEALER_LOGO_DELETED':
      return <Tag color="red">Xóa Logo</Tag>
    default:
      return <Tag>{action}</Tag>
  }
}

export const DealerLogoHistoryTable: React.FC<DealerLogoHistoryTableProps> = ({
  scope,
  initialDealerId,
  hideDealerFilter = false,
}) => {
  const isAdmin = scope.role === 'ADMIN'
  const [dealerId, setDealerId] = useState<number | undefined>(
    isAdmin ? initialDealerId : undefined
  )
  const [action, setAction] = useState<string | undefined>(undefined)
  const [dealers, setDealers] = useState<Dealer[]>([])
  const [items, setItems] = useState<DealerLogoEvent[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(15)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isAdmin && !hideDealerFilter) {
      activityHistoryService
        .getDealersForFilter(scope)
        .then(setDealers)
        .catch(() => {})
    }
  }, [isAdmin, hideDealerFilter, scope])

  const loadHistory = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)
      try {
        const res = await activityHistoryService.getDealerLogoHistory(
          scope,
          { dealerId: isAdmin ? dealerId : undefined, action, page, size },
          signal
        )
        setItems(res.content || [])
        setTotal(res.totalElements || 0)
      } catch (err) {
        if (!axios.isCancel(err)) {
          setError(extractErrorMessage(err))
        }
      } finally {
        setLoading(false)
      }
    },
    [scope, isAdmin, dealerId, action, page, size]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadHistory(controller.signal)
    return () => controller.abort()
  }, [loadHistory])

  const columns: ColumnsType<DealerLogoEvent> = [
    {
      title: 'Thời gian (UTC+7)',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 165,
      render: (val: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    ...(isAdmin
      ? [
          {
            title: 'Đại lý',
            key: 'dealer',
            width: 210,
            render: (_: unknown, r: DealerLogoEvent) => (
              <div>
                <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.dealerName || '—'}</div>
                {r.dealerCode ? (
                  <div style={{ fontSize: 11, color: '#64748B', fontFamily: "'IBM Plex Mono', monospace" }}>
                    {r.dealerCode}
                  </div>
                ) : null}
              </div>
            ),
          },
        ]
      : []),
    {
      title: 'Hành động',
      dataIndex: 'action',
      key: 'action',
      width: 150,
      render: (a: string) => renderLogoAction(a),
    },
    {
      title: 'Phiên bản',
      dataIndex: 'logoVersion',
      key: 'logoVersion',
      width: 90,
      align: 'center',
      render: (v: number) => <Tag style={{ fontFamily: "'IBM Plex Mono', monospace" }}>v{v}</Tag>,
    },
    {
      title: 'Tên file & Kích thước',
      key: 'file',
      width: 220,
      render: (_: unknown, r: DealerLogoEvent) => (
        <div style={{ fontSize: 12 }}>
          <div style={{ color: '#0F172A' }}>{r.originalFilename || '—'}</div>
          {r.fileSize ? (
            <div style={{ color: '#64748B', fontSize: 11 }}>
              {r.contentType ? `${r.contentType} · ` : ''}
              {formatBytes(r.fileSize)}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Người thực hiện',
      key: 'actor',
      width: 170,
      render: (_: unknown, r: DealerLogoEvent) => (
        <div>
          <Text strong style={{ fontSize: 12.5 }}>{r.actorUsername || '—'}</Text>
          {r.actorRole ? (
            <Tag color={r.actorRole === 'ADMIN' ? 'purple' : 'blue'} style={{ marginLeft: 6, fontSize: 10 }}>
              {r.actorRole}
            </Tag>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Kết quả',
      dataIndex: 'result',
      key: 'result',
      width: 100,
      render: (res: string) => (
        <Tag color={res === 'SUCCESS' ? 'success' : 'error'}>{res}</Tag>
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Space wrap>
        {isAdmin && !hideDealerFilter && (
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Lọc theo đại lý"
            style={{ width: 240 }}
            value={dealerId}
            onChange={v => {
              setDealerId(v)
              setPage(0)
            }}
            options={dealers.map(d => ({
              value: d.id,
              label: `${d.code} — ${d.name}`,
            }))}
          />
        )}
        <Select
          allowClear
          placeholder="Lọc thao tác"
          style={{ width: 190 }}
          value={action}
          onChange={v => {
            setAction(v)
            setPage(0)
          }}
          options={[
            { value: 'DEALER_LOGO_CREATED', label: 'Tải lên Logo mới' },
            { value: 'DEALER_LOGO_UPDATED', label: 'Cập nhật Logo' },
            { value: 'DEALER_LOGO_DELETED', label: 'Xóa Logo' },
          ]}
        />
        <Button icon={<ReloadOutlined spin={loading} />} onClick={() => loadHistory()}>
          Làm mới
        </Button>
      </Space>

      {error && <Alert type="error" showIcon message={error} />}

      <Table
        rowKey="id"
        size="small"
        loading={loading}
        dataSource={items}
        columns={columns}
        scroll={{ x: 860 }}
        locale={{ emptyText: <Empty description="Chưa có lịch sử cập nhật Logo đại lý" /> }}
        pagination={{
          current: page + 1,
          pageSize: size,
          total,
          showSizeChanger: true,
          onChange: (p, s) => {
            setPage(p - 1)
            setSize(s)
          },
        }}
      />
    </div>
  )
}
