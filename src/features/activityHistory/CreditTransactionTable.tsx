import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Empty, Space, Table, Tag, Tooltip, message } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import type { SorterResult } from 'antd/es/table/interface'
import { EyeOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import {
  ActivityDrawerItem,
  ActivityFilterState,
  ActivityScope,
  CutQuotaLedgerRecord,
  CutQuotaStatsRecord,
} from '@/types/activityHistory'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import { formatVietnamDateTime } from '@/utils/activityTime'
import { extractErrorMessage } from '@/utils/error'
import { ActivityFilters } from './ActivityFilters'
import { ActivityDetailDrawer } from './ActivityDetailDrawer'

interface CreditTransactionTableProps {
  scope: ActivityScope
  initialUserId?: number
  initialUsername?: string
  initialDealerId?: number
  hideFilters?: boolean
  hideDealerFilter?: boolean
  onSelectUsername?: (username: string, userId?: number | null) => void
  onSelectDealer?: (dealerId: number) => void
}

export const CreditTransactionTable: React.FC<CreditTransactionTableProps> = ({
  scope,
  initialUserId,
  initialUsername,
  initialDealerId,
  hideFilters = false,
  hideDealerFilter = false,
  onSelectUsername,
  onSelectDealer,
}) => {
  const { t } = useTranslation('activityHistory')
  const [filter, setFilter] = useState<ActivityFilterState>({
    datePreset: 'all',
    userId: initialUserId,
    username: initialUsername,
    dealerId: initialDealerId,
    sortBy: 'createdAt',
    sortDirection: 'DESC',
  })
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [rows, setRows] = useState<CutQuotaLedgerRecord[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [stats, setStats] = useState<CutQuotaStatsRecord | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drawerItem, setDrawerItem] = useState<ActivityDrawerItem | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    setFilter(prev => ({
      ...prev,
      userId: initialUserId ?? prev.userId,
      username: initialUsername ?? prev.username,
      dealerId: initialDealerId ?? prev.dealerId,
    }))
    setPage(0)
  }, [initialUserId, initialUsername, initialDealerId])

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      if (scope.role !== 'ADMIN') return
      setLoading(true)
      setError(null)
      try {
        // Resolve username to userId server-side if userId is not already fixed
        let effectiveUserId = filter.userId
        const usernameQuery = filter.username?.trim()
        if (!effectiveUserId && usernameQuery) {
          const userPage = await activityHistoryService.getUsersActivity(
            scope,
            { search: usernameQuery, dealerId: filter.dealerId, page: 0, size: 10 },
            signal
          )
          const exact = (userPage.content || []).find(
            u => u.username.toLowerCase() === usernameQuery.toLowerCase()
          )
          const matched = exact || (userPage.content || [])[0]
          if (!matched) {
            setRows([])
            setTotalElements(0)
            setLoading(false)
            return
          }
          effectiveUserId = matched.id
        }

        const mappedStatus =
          filter.status === 'FAIL'
            ? 'FAILED'
            : filter.status === 'SUCCESS' || filter.status === 'REFUNDED'
              ? filter.status
              : undefined

        const [ledgerRes, statsRes] = await Promise.all([
          activityHistoryService.getCutQuotaLedger(
            scope,
            {
              dealerId: filter.dealerId,
              userId: effectiveUserId,
              transactionType: filter.transactionType,
              status: mappedStatus,
              from: filter.from,
              to: filter.to,
              page,
              size: pageSize,
              sortBy: filter.sortBy || 'createdAt',
              sortDirection: filter.sortDirection || 'DESC',
            },
            signal
          ),
          activityHistoryService
            .getCutQuotaStats(scope, filter.dealerId, signal)
            .catch(() => null),
        ])

        setRows(ledgerRes.content || [])
        setTotalElements(ledgerRes.totalElements || 0)
        setStats(statsRes)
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
      userId: initialUserId,
      sortBy: prev.sortBy,
      sortDirection: prev.sortDirection,
    }))
    setPage(0)
  }

  const handleReset = () => {
    setFilter({
      datePreset: 'all',
      userId: initialUserId,
      username: initialUsername,
      dealerId: initialDealerId,
      sortBy: 'createdAt',
      sortDirection: 'DESC',
    })
    setPage(0)
  }

  const handleExport = () => {
    try {
      activityExportService.exportCutQuotaLedgerCsv(scope, rows)
      message.success('Đã xuất sổ cái giao dịch lượt cắt (CSV)')
    } catch (err) {
      message.error(extractErrorMessage(err))
    }
  }

  const handleTableChange = (
    pagination: TablePaginationConfig,
    _filters: unknown,
    sorter: SorterResult<CutQuotaLedgerRecord> | SorterResult<CutQuotaLedgerRecord>[]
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

  const columns: ColumnsType<CutQuotaLedgerRecord> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 60,
      render: (_: unknown, __: CutQuotaLedgerRecord, idx: number) => (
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
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    {
      title: t('table.username'),
      dataIndex: 'username',
      key: 'username',
      width: 140,
      render: (val: string | null | undefined, rec) =>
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
          <span style={{ color: '#94A3B8' }}>—</span>
        ),
    },
    {
      title: t('table.dealer'),
      dataIndex: 'dealerName',
      key: 'dealerName',
      width: 165,
      render: (val: string | null | undefined, rec) =>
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
          '—'
        ),
    },
    {
      title: 'Loại giao dịch',
      dataIndex: 'transactionType',
      key: 'transactionType',
      width: 125,
      render: (tp: string) => {
        const color =
          tp === 'ALLOCATE'
            ? 'blue'
            : tp === 'CONSUME'
              ? 'orange'
              : tp === 'REFUND'
                ? 'green'
                : 'purple'
        return <Tag color={color}>{tp}</Tag>
      },
    },
    {
      title: 'Số dư trước',
      dataIndex: 'balanceBefore',
      key: 'balanceBefore',
      width: 110,
      align: 'right',
      render: (v: number) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
          {Number(v).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      title: 'Biến động',
      dataIndex: 'delta',
      key: 'delta',
      width: 100,
      align: 'right',
      render: (v: number) => (
        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontWeight: 700,
            color: v >= 0 ? '#16A34A' : '#DC2626',
          }}
        >
          {v >= 0 ? `+${v}` : v}
        </span>
      ),
    },
    {
      title: 'Số dư sau',
      dataIndex: 'balanceAfter',
      key: 'balanceAfter',
      width: 110,
      align: 'right',
      render: (v: number) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, color: '#111827' }}>
          {Number(v).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      title: 'Cut Job ID',
      dataIndex: 'cutJobId',
      key: 'cutJobId',
      width: 105,
      render: (v?: number | null) =>
        v ? <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>#{v}</span> : '—',
    },
    {
      title: 'Người thực hiện',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 130,
      render: (v?: string | null) => v || '—',
    },
    {
      title: t('table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (st: string) => (
        <Tag color={st === 'SUCCESS' ? 'success' : st === 'REFUNDED' ? 'warning' : 'error'}>
          {st}
        </Tag>
      ),
    },
    {
      title: 'Ghi chú',
      dataIndex: 'notes',
      key: 'notes',
      ellipsis: true,
      render: (v?: string | null) =>
        v ? (
          <Tooltip title={v}>
            <span style={{ fontSize: 12.5, color: '#475569' }}>{v}</span>
          </Tooltip>
        ) : (
          '—'
        ),
    },
    {
      title: t('table.actions'),
      key: 'actions',
      width: 90,
      align: 'center',
      render: (_: unknown, rec) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={e => {
            e.stopPropagation()
            setDrawerItem({ kind: 'CREDIT_LEDGER', data: rec })
          }}
        >
          {t('table.detail')}
        </Button>
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {!hideFilters && (
        <ActivityFilters
          scope={scope}
          filter={filter}
          loading={loading}
          hideDealerFilter={hideDealerFilter}
          showTxTypeFilter
          showStatusFilter
          showExport
          onApply={handleApply}
          onReset={handleReset}
          onRefresh={() => setRefreshTick(x => x + 1)}
          onExport={handleExport}
        />
      )}

      {stats && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            padding: '10px 14px',
            background: '#F8FAFC',
            border: '1px solid #E5E7EB',
            borderRadius: 8,
            fontSize: 13,
            color: '#475569',
          }}
        >
          <span>
            Đã cấp: <strong style={{ color: '#2563EB' }}>{stats.totalAllocatedCuts.toLocaleString('vi-VN')}</strong>
          </span>
          <span>
            Đã tiêu thụ: <strong style={{ color: '#D97706' }}>{stats.totalConsumedCuts.toLocaleString('vi-VN')}</strong>
          </span>
          <span>
            Đã hoàn: <strong style={{ color: '#16A34A' }}>{stats.totalRefundedCuts.toLocaleString('vi-VN')}</strong>
          </span>
          <span>
            Còn lại: <strong style={{ color: '#111827' }}>{stats.totalRemainingCuts.toLocaleString('vi-VN')}</strong>
          </span>
          <span>
            Điều chỉnh ròng: <strong style={{ color: '#111827' }}>{stats.totalAdjustedCuts.toLocaleString('vi-VN')}</strong>
          </span>
        </div>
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

      <Space style={{ fontSize: 12.5, color: '#475569' }}>
        <span>
          Nguồn dữ liệu (Read-Only): <code>GET /api/admin/cut-quota/ledger</code>
        </span>
      </Space>

      <Table
        rowKey="id"
        size="small"
        sticky
        loading={loading}
        columns={columns}
        dataSource={rows}
        locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        scroll={{ x: 1200 }}
        onChange={handleTableChange}
        onRow={rec => ({
          onClick: () => setDrawerItem({ kind: 'CREDIT_LEDGER', data: rec }),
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
