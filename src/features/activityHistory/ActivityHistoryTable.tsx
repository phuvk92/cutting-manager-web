import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Button, Checkbox, Empty, Popover, Space, Table, Tag, Tooltip, message } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import type { SorterResult } from 'antd/es/table/interface'
import { EyeOutlined, SettingOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import {
  ActivityDrawerItem,
  ActivityFilterState,
  ActivityScope,
  AuditLogV2Record,
} from '@/types/activityHistory'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import { formatVietnamDateTime } from '@/utils/activityTime'
import { extractErrorMessage } from '@/utils/error'
import { ActivityFilters } from './ActivityFilters'
import { ActivityDetailDrawer } from './ActivityDetailDrawer'

interface ActivityHistoryTableProps {
  scope: ActivityScope
  initialUsername?: string
  initialUserId?: number
  initialDealerId?: number
  hideFilters?: boolean
  hideDealerFilter?: boolean
  onSelectUsername?: (username: string, userId?: number | null) => void
  onSelectDealer?: (dealerId: number) => void
}

const DEFAULT_VISIBLE_COLS = [
  'stt',
  'createdAt',
  'username',
  'userId',
  'dealerName',
  'httpMethod',
  'endpoint',
  'clientName',
  'result',
  'executionTimeMs',
  'actions',
]

export const ActivityHistoryTable: React.FC<ActivityHistoryTableProps> = ({
  scope,
  initialUsername,
  initialUserId,
  initialDealerId,
  hideFilters = false,
  hideDealerFilter = false,
  onSelectUsername,
  onSelectDealer,
}) => {
  const { t } = useTranslation('activityHistory')
  const [filter, setFilter] = useState<ActivityFilterState>({
    datePreset: 'all',
    username: initialUsername,
    userId: initialUserId,
    dealerId: initialDealerId,
    sortBy: 'createdAt',
    sortDirection: 'DESC',
  })
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [rows, setRows] = useState<AuditLogV2Record[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [visibleCols, setVisibleCols] = useState<string[]>(DEFAULT_VISIBLE_COLS)
  const [drawerItem, setDrawerItem] = useState<ActivityDrawerItem | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    setFilter(prev => ({
      ...prev,
      username: initialUsername ?? prev.username,
      userId: initialUserId ?? prev.userId,
      dealerId: initialDealerId ?? prev.dealerId,
    }))
    setPage(0)
  }, [initialUsername, initialUserId, initialDealerId])

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      if (scope.role !== 'ADMIN') return
      setLoading(true)
      setError(null)
      try {
        const res = await activityHistoryService.getAuditV2Logs(
          scope,
          {
            keyword: filter.keyword?.trim() || undefined,
            username: filter.username?.trim() || undefined,
            userId: filter.userId,
            dealerId: filter.dealerId,
            httpMethod: filter.httpMethod,
            result: filter.status === 'SUCCESS' || filter.status === 'FAIL' ? filter.status : undefined,
            from: filter.from,
            to: filter.to,
            page,
            size: pageSize,
            sortBy: filter.sortBy || 'createdAt',
            sortDirection: filter.sortDirection || 'DESC',
          },
          signal
        )
        setRows(res.content || [])
        setTotalElements(res.totalElements || 0)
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
    [scope, filter, page, pageSize]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData, refreshTick])

  const handleApply = (next: ActivityFilterState) => {
    setFilter(prev => ({
      ...next,
      sortBy: prev.sortBy,
      sortDirection: prev.sortDirection,
    }))
    setPage(0)
  }

  const handleReset = () => {
    setFilter({
      datePreset: 'all',
      username: initialUsername,
      userId: initialUserId,
      dealerId: initialDealerId,
      sortBy: 'createdAt',
      sortDirection: 'DESC',
    })
    setPage(0)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await activityExportService.exportAuditV2ServerCsv(scope, {
        keyword: filter.keyword?.trim() || undefined,
        username: filter.username?.trim() || undefined,
        userId: filter.userId,
        dealerId: filter.dealerId,
        httpMethod: filter.httpMethod,
        result: filter.status === 'SUCCESS' || filter.status === 'FAIL' ? filter.status : undefined,
        from: filter.from,
        to: filter.to,
      })
      message.success('Đã xuất file CSV từ máy chủ')
    } catch (err) {
      message.error(extractErrorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: unknown,
    sorter: SorterResult<AuditLogV2Record> | SorterResult<AuditLogV2Record>[]
  ) => {
    const singleSorter = Array.isArray(sorter) ? sorter[0] : sorter
    if (singleSorter?.field && singleSorter.order) {
      setFilter(prev => ({
        ...prev,
        sortBy: String(singleSorter.field),
        sortDirection: singleSorter.order === 'ascend' ? 'ASC' : 'DESC',
      }))
    }
    setPage((pagination.current ?? 1) - 1)
    setPageSize(pagination.pageSize ?? 20)
  }

  const allColumns: ColumnsType<AuditLogV2Record> = useMemo(
    () => [
      {
        title: t('table.stt'),
        key: 'stt',
        width: 64,
        render: (_: unknown, __: AuditLogV2Record, idx: number) => (
          <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
            {page * pageSize + idx + 1}
          </span>
        ),
      },
      {
        title: t('table.time'),
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 170,
        sorter: true,
        render: (val: string) => (
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#111827' }}>
            {formatVietnamDateTime(val)}
          </span>
        ),
      },
      {
        title: t('table.username'),
        dataIndex: 'username',
        key: 'username',
        width: 145,
        render: (val: string | null, rec) =>
          val ? (
            <Button
              type="link"
              size="small"
              style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
              onClick={e => {
                e.stopPropagation()
                onSelectUsername?.(val, rec.userId)
              }}
            >
              {val}
            </Button>
          ) : (
            <Tag color="default">CLIENT_ONLY</Tag>
          ),
      },
      {
        title: t('table.userId'),
        dataIndex: 'userId',
        key: 'userId',
        width: 85,
        render: (val: number | null) =>
          val !== null && val !== undefined ? (
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>#{val}</span>
          ) : (
            '—'
          ),
      },
      {
        title: t('table.dealer'),
        dataIndex: 'dealerName',
        key: 'dealerName',
        width: 170,
        render: (val: string | null, rec) =>
          val ? (
            <Button
              type="link"
              size="small"
              style={{ padding: 0, color: '#2563EB' }}
              onClick={e => {
                e.stopPropagation()
                if (rec.dealerId) onSelectDealer?.(rec.dealerId)
              }}
            >
              {val}
            </Button>
          ) : (
            <span style={{ color: '#94A3B8' }}>—</span>
          ),
      },
      {
        title: t('table.activity'),
        dataIndex: 'httpMethod',
        key: 'httpMethod',
        width: 110,
        render: (method: string, rec) => (
          <Space size={4}>
            <Tag color={method === 'GET' ? 'blue' : method === 'POST' ? 'green' : 'orange'}>
              {method}
            </Tag>
            <Tag>{rec.apiVersion || 'V2'}</Tag>
          </Space>
        ),
      },
      {
        title: t('table.endpoint'),
        dataIndex: 'endpoint',
        key: 'endpoint',
        ellipsis: true,
        render: (val: string) => (
          <Tooltip title={val}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#111827' }}>
              {val}
            </span>
          </Tooltip>
        ),
      },
      {
        title: t('table.client'),
        dataIndex: 'clientName',
        key: 'clientName',
        width: 150,
        render: (val: string | null, rec) => (
          <span style={{ fontSize: 12.5, color: '#475569' }}>
            {val || rec.clientId || '—'}
          </span>
        ),
      },
      {
        title: t('table.status'),
        dataIndex: 'result',
        key: 'result',
        width: 130,
        render: (res: string, rec) => (
          <Tag color={res === 'SUCCESS' ? 'success' : 'error'}>
            {res} ({rec.httpStatus})
          </Tag>
        ),
      },
      {
        title: t('table.latency'),
        dataIndex: 'executionTimeMs',
        key: 'executionTimeMs',
        width: 95,
        sorter: true,
        render: (ms: number) => (
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#475569' }}>
            {ms} ms
          </span>
        ),
      },
      {
        title: t('table.actions'),
        key: 'actions',
        width: 95,
        align: 'center',
        render: (_: unknown, rec) => (
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={e => {
              e.stopPropagation()
              setDrawerItem({ kind: 'AUDIT_V2', data: rec })
            }}
          >
            {t('table.detail')}
          </Button>
        ),
      },
    ],
    [page, pageSize, t, onSelectUsername, onSelectDealer]
  )

  const columns = useMemo(
    () => allColumns.filter(col => visibleCols.includes(String(col.key))),
    [allColumns, visibleCols]
  )

  const columnSelectorContent = (
    <Checkbox.Group
      value={visibleCols}
      onChange={vals => {
        const next = vals.map(String)
        if (next.length > 0) setVisibleCols(next)
      }}
      style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
    >
      {allColumns.map(col => (
        <Checkbox key={String(col.key)} value={String(col.key)}>
          {String(col.title)}
        </Checkbox>
      ))}
    </Checkbox.Group>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {!hideFilters && (
        <ActivityFilters
          scope={scope}
          filter={filter}
          loading={loading}
          exporting={exporting}
          hideDealerFilter={hideDealerFilter}
          showMethodFilter
          showStatusFilter
          showExport
          onApply={handleApply}
          onReset={handleReset}
          onRefresh={() => setRefreshTick(x => x + 1)}
          onExport={handleExport}
        />
      )}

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

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5, color: '#475569' }}>
          Nguồn dữ liệu: <code>GET /api/admin/audit/v2</code> (Internal API V2)
        </span>
        <Popover
          trigger="click"
          placement="bottomRight"
          title={t('filters.columnsSetting')}
          content={columnSelectorContent}
        >
          <Button size="small" icon={<SettingOutlined />}>
            {t('filters.columnsSetting')}
          </Button>
        </Popover>
      </div>

      <Table
        rowKey="id"
        size="small"
        sticky
        loading={loading}
        columns={columns}
        dataSource={rows}
        locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        scroll={{ x: 1150 }}
        onChange={handleTableChange}
        onRow={rec => ({
          onClick: () => setDrawerItem({ kind: 'AUDIT_V2', data: rec }),
          style: { cursor: 'pointer' },
        })}
        pagination={{
          current: page + 1,
          pageSize,
          total: totalElements,
          showSizeChanger: true,
          pageSizeOptions: ['20', '50', '100'],
          showTotal: total => t('table.totalRecords', { total }),
        }}
      />

      <ActivityDetailDrawer
        open={drawerItem !== null}
        item={drawerItem}
        scope={scope}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  )
}
