import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Empty, Segmented, Space, Table, Tag, message } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { EyeOutlined, FileImageOutlined, ShareAltOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import {
  ActivityDrawerItem,
  ActivityFilterState,
  ActivityScope,
  AdminShareActivity,
  UserSavedFile,
} from '@/types/activityHistory'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import { activityExportService } from '@/services/activityHistory/activityExportService'
import { formatVietnamDateTime } from '@/utils/activityTime'
import { formatBytes } from '@/utils/formatters'
import { extractErrorMessage } from '@/utils/error'
import { ActivityFilters } from './ActivityFilters'
import { ActivityDetailDrawer } from './ActivityDetailDrawer'

type SvgMode = 'V2_SAVED_FILES' | 'SHARE_ACTIVITY'

interface SvgAccessHistoryTableProps {
  scope: ActivityScope
  initialUserId?: number
  initialUsername?: string
  initialDealerId?: number
  hideFilters?: boolean
  hideDealerFilter?: boolean
  onSelectUsername?: (username: string, userId?: number | null) => void
  onSelectDealer?: (dealerId: number) => void
}

export const SvgAccessHistoryTable: React.FC<SvgAccessHistoryTableProps> = ({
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
  const isAdmin = scope.role === 'ADMIN'

  // For Admin: allow viewing both Share Activity (PREVIEW/DOWNLOAD/CREATE) and V2 Saved Files
  // For Dealer: ONLY tenant-isolated V2 Saved Files (/api/agent/v2/user-files)
  const [mode, setMode] = useState<SvgMode>('V2_SAVED_FILES')
  const [filter, setFilter] = useState<ActivityFilterState>({
    datePreset: 'all',
    userId: initialUserId,
    username: initialUsername,
    dealerId: isAdmin ? initialDealerId : undefined,
  })
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [savedFiles, setSavedFiles] = useState<UserSavedFile[]>([])
  const [shareEvents, setShareEvents] = useState<AdminShareActivity[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [drawerItem, setDrawerItem] = useState<ActivityDrawerItem | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    setFilter(prev => ({
      ...prev,
      userId: initialUserId ?? prev.userId,
      username: initialUsername ?? prev.username,
      dealerId: isAdmin ? (initialDealerId ?? prev.dealerId) : undefined,
    }))
    setPage(0)
  }, [initialUserId, initialUsername, initialDealerId, isAdmin])

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)
      try {
        if (mode === 'SHARE_ACTIVITY' && isAdmin) {
          const res = await activityHistoryService.getShareActivityHistory(
            scope,
            {
              keyword: (filter.keyword || filter.username)?.trim() || undefined,
              action: filter.shareAction,
              result: filter.status === 'SUCCESS' ? 'SUCCESS' : filter.status === 'FAIL' ? 'FAILED' : undefined,
              from: filter.from,
              to: filter.to,
              page,
              size: pageSize,
              sort: 'timestamp,desc',
            },
            signal
          )
          setShareEvents(res.content || [])
          setTotalElements(res.totalElements || 0)
        } else {
          const res = await activityHistoryService.getUserFilesV2(
            scope,
            {
              keyword: (filter.keyword || filter.username)?.trim() || undefined,
              dealerId: isAdmin ? filter.dealerId : undefined,
              userId: filter.userId,
              createdFrom: filter.from,
              createdTo: filter.to,
              page,
              size: pageSize,
              sort: 'createdAt,desc',
            },
            signal
          )
          setSavedFiles(res.content || [])
          setTotalElements(res.totalElements || 0)
        }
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
    [scope, isAdmin, mode, filter, page, pageSize]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)
    return () => controller.abort()
  }, [loadData, refreshTick])

  const handleApply = (next: ActivityFilterState) => {
    setFilter({
      ...next,
      dealerId: isAdmin ? next.dealerId : undefined,
    })
    setPage(0)
  }

  const handleReset = () => {
    setFilter({
      datePreset: 'all',
      userId: initialUserId,
      username: initialUsername,
      dealerId: isAdmin ? initialDealerId : undefined,
    })
    setPage(0)
  }

  const handleExport = () => {
    try {
      if (mode === 'SHARE_ACTIVITY' && isAdmin) {
        activityExportService.exportShareActivityCsv(scope, shareEvents)
      } else {
        activityExportService.exportUserFilesV2Csv(scope, savedFiles)
      }
      message.success('Đã xuất file CSV')
    } catch (err) {
      message.error(extractErrorMessage(err))
    }
  }

  const savedFileColumns: ColumnsType<UserSavedFile> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 60,
      render: (_: unknown, __: UserSavedFile, idx: number) => (
        <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {page * pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: 'Thời gian tạo (UTC+7)',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (val: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    {
      title: 'Tên file SVG',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      render: (name: string, rec) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{name}</div>
          {rec.originalFileName && (
            <div style={{ fontSize: 11.5, color: '#475569' }}>{rec.originalFileName}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Danh mục',
      key: 'category',
      width: 150,
      render: (_: unknown, rec) => rec.category?.name || '—',
    },
    {
      title: 'Người tạo',
      key: 'createdBy',
      width: 150,
      render: (_: unknown, rec) =>
        rec.createdBy?.username ? (
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
            onClick={e => {
              e.stopPropagation()
              onSelectUsername?.(rec.createdBy.username, rec.createdBy.id)
            }}
          >
            {rec.createdBy.username}
          </Button>
        ) : (
          '—'
        ),
    },
    ...(isAdmin
      ? [
          {
            title: t('table.dealer'),
            key: 'dealer',
            width: 160,
            render: (_: unknown, rec: UserSavedFile) =>
              rec.dealer?.name ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, color: '#2563EB' }}
                  onClick={e => {
                    e.stopPropagation()
                    if (rec.dealer?.id) onSelectDealer?.(rec.dealer.id)
                  }}
                >
                  {rec.dealer.name}
                </Button>
              ) : (
                '—'
              ),
          },
        ]
      : []),
    {
      title: 'Kích thước',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 100,
      render: (sz: number) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {formatBytes(sz)}
        </span>
      ),
    },
    {
      title: t('table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      render: (st: string) => <Tag color={st === 'ACTIVE' ? 'success' : 'default'}>{st}</Tag>,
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
            setDrawerItem({ kind: 'USER_FILE_V2', data: rec })
          }}
        >
          {t('table.detail')}
        </Button>
      ),
    },
  ]

  const shareColumns: ColumnsType<AdminShareActivity> = [
    {
      title: t('table.stt'),
      key: 'stt',
      width: 60,
      render: (_: unknown, __: AdminShareActivity, idx: number) => (
        <span style={{ color: '#475569', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {page * pageSize + idx + 1}
        </span>
      ),
    },
    {
      title: t('table.time'),
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 170,
      render: (val: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    {
      title: 'Hành động SVG',
      dataIndex: 'action',
      key: 'action',
      width: 135,
      render: (act: string, rec) => <Tag color="blue">{rec.actionDisplay || act}</Tag>,
    },
    {
      title: 'Tên file SVG',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      render: (name: string | undefined, rec) => (
        <div>
          <div style={{ fontWeight: 600, color: '#111827' }}>{name || '—'}</div>
          {rec.fileId && (
            <div style={{ fontSize: 11.5, color: '#475569', fontFamily: "'IBM Plex Mono', monospace" }}>
              File ID: #{rec.fileId}
            </div>
          )}
        </div>
      ),
    },
    {
      title: t('table.username'),
      dataIndex: 'actorUsername',
      key: 'actorUsername',
      width: 140,
      render: (val?: string) =>
        val ? (
          <Button
            type="link"
            size="small"
            style={{ padding: 0, fontWeight: 600, color: '#2563EB' }}
            onClick={e => {
              e.stopPropagation()
              onSelectUsername?.(val)
            }}
          >
            {val}
          </Button>
        ) : (
          '—'
        ),
    },
    {
      title: t('table.dealer'),
      dataIndex: 'dealerName',
      key: 'dealerName',
      width: 150,
      render: (val?: string) => val || '—',
    },
    {
      title: 'Thiết bị / Client',
      key: 'client',
      width: 160,
      render: (_: unknown, rec) => (
        <span style={{ fontSize: 12, color: '#475569' }}>
          {rec.clientRecipient || rec.clientSource || rec.clientIp || '—'}
        </span>
      ),
    },
    {
      title: t('table.status'),
      dataIndex: 'result',
      key: 'result',
      width: 110,
      render: (res: string) => <Tag color={res === 'SUCCESS' ? 'success' : 'error'}>{res}</Tag>,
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
            setDrawerItem({ kind: 'SHARE_ACTIVITY', data: rec })
          }}
        >
          {t('table.detail')}
        </Button>
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Alert
        type="info"
        showIcon
        message="Lưu ý phạm vi dữ liệu SVG V2"
        description={
          isAdmin
            ? 'Hiển thị Bản lưu SVG V2 (/api/admin/v2/user-files) và Nhật ký chia sẻ/preview/download SVG (/api/admin/shares/activity-history). Nhật ký mở mẫu kho thiết kế OPEN_FILE hiện chỉ ghi nhận ở API V1 (/api/audit-logs) nên không được gọi.'
            : 'Hiển thị danh sách Bản lưu SVG V2 thuộc đại lý của bạn (/api/agent/v2/user-files). Backend chưa cung cấp API V2 nhật ký mở mẫu kho hoặc chia sẻ theo phạm vi Đại lý.'
        }
        style={{ background: '#F8FAFC', borderColor: '#E5E7EB', borderRadius: 8 }}
      />

      {isAdmin && (
        <Space>
          <Segmented
            value={mode}
            onChange={val => {
              setMode(val as SvgMode)
              setPage(0)
            }}
            options={[
              {
                label: (
                  <Space size={6}>
                    <FileImageOutlined />
                    <span>Bản lưu SVG V2</span>
                  </Space>
                ),
                value: 'V2_SAVED_FILES',
              },
              {
                label: (
                  <Space size={6}>
                    <ShareAltOutlined />
                    <span>Chia sẻ / Preview / Download SVG</span>
                  </Space>
                ),
                value: 'SHARE_ACTIVITY',
              },
            ]}
          />
        </Space>
      )}

      {!hideFilters && (
        <ActivityFilters
          scope={scope}
          filter={filter}
          loading={loading}
          hideDealerFilter={!isAdmin || hideDealerFilter || mode === 'SHARE_ACTIVITY'}
          showStatusFilter={mode === 'SHARE_ACTIVITY'}
          showShareActionFilter={mode === 'SHARE_ACTIVITY'}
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

      {mode === 'SHARE_ACTIVITY' && isAdmin ? (
        <Table
          rowKey="id"
          size="small"
          sticky
          loading={loading}
          columns={shareColumns}
          dataSource={shareEvents}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          scroll={{ x: 1050 }}
          onChange={(p: TablePaginationConfig) => {
            setPage((p.current ?? 1) - 1)
            setPageSize(p.pageSize ?? 20)
          }}
          onRow={rec => ({
            onClick: () => setDrawerItem({ kind: 'SHARE_ACTIVITY', data: rec }),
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
      ) : (
        <Table
          rowKey="id"
          size="small"
          sticky
          loading={loading}
          columns={savedFileColumns}
          dataSource={savedFiles}
          locale={{ emptyText: <Empty description={t('emptyHistory')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          scroll={{ x: 1000 }}
          onChange={(p: TablePaginationConfig) => {
            setPage((p.current ?? 1) - 1)
            setPageSize(p.pageSize ?? 20)
          }}
          onRow={rec => ({
            onClick: () => setDrawerItem({ kind: 'USER_FILE_V2', data: rec }),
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
      )}

      <ActivityDetailDrawer
        open={drawerItem !== null}
        item={drawerItem}
        scope={scope}
        onClose={() => setDrawerItem(null)}
      />
    </div>
  )
}
