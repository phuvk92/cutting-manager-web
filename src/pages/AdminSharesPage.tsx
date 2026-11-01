import React, { useCallback, useEffect, useState } from 'react'
import { Tabs, Card, Breadcrumb, Button, message } from 'antd'
import {
  ShareAltOutlined,
  CrownOutlined,
  UsergroupAddOutlined,
  HistoryOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/common/PageHeader'
import {
  AdminShareItem,
  AdminShareStats,
  AdminShareActivity,
  AdminShareFilterParams,
  AdminShareActivityFilterParams,
} from '@/types/adminShare'
import { adminShareService } from '@/services/adminShare/adminShareService'
import { AdminShareStatsCards } from '@/features/adminShares/AdminShareStatsCards'
import { AdminShareFilterBar, AdminShareFilterValues } from '@/features/adminShares/AdminShareFilterBar'
import { AdminShareTable } from '@/features/adminShares/AdminShareTable'
import { AdminShareDetailDrawer } from '@/features/adminShares/AdminShareDetailDrawer'
import { AdminShareRevokeModal } from '@/features/adminShares/AdminShareRevokeModal'
import { AdminShareActivityTable } from '@/features/adminShares/AdminShareActivityTable'

export const AdminSharesPage: React.FC = () => {
  const { t } = useTranslation('shares')
  const [activeTab, setActiveTab] = useState<'ALL' | 'ADMIN' | 'CLIENT' | 'HISTORY'>('ALL')

  // Stats
  const [stats, setStats] = useState<AdminShareStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(false)

  // Filter state for shares
  const [filterValues, setFilterValues] = useState<AdminShareFilterValues>({
    status: 'ALL',
    shareType: 'ALL',
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  // Share list state
  const [shares, setShares] = useState<AdminShareItem[]>([])
  const [totalShares, setTotalShares] = useState(0)
  const [loadingShares, setLoadingShares] = useState(false)

  // Activity history state (Tab 4)
  const [activities, setActivities] = useState<AdminShareActivity[]>([])
  const [totalActivities, setTotalActivities] = useState(0)
  const [loadingActivities, setLoadingActivities] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const [activityPageSize, setActivityPageSize] = useState(10)
  const [activityFilters, setActivityFilters] = useState<AdminShareActivityFilterParams>({})

  // Selected share for Drawer & Modal
  const [selectedShare, setSelectedShare] = useState<AdminShareItem | null>(null)
  const [detailVisible, setDetailVisible] = useState(false)
  const [revokeVisible, setRevokeVisible] = useState(false)

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true)
      const data = await adminShareService.getStatistics()
      setStats(data)
    } catch (err: any) {
      console.error('Failed to load stats', err)
    } finally {
      setLoadingStats(false)
    }
  }, [])

  // Fetch shares
  const fetchShares = useCallback(async () => {
    try {
      setLoadingShares(true)
      const tabShareType =
        activeTab === 'ADMIN'
          ? 'ADMIN_TO_CLIENT'
          : activeTab === 'CLIENT'
          ? 'CLIENT_TO_CLIENT'
          : filterValues.shareType

      const params: AdminShareFilterParams = {
        shareType: tabShareType,
        status: filterValues.status,
        keyword: filterValues.keyword,
        dealerId: filterValues.dealerId,
        from: filterValues.dateRange ? filterValues.dateRange[0] : undefined,
        to: filterValues.dateRange ? filterValues.dateRange[1] : undefined,
        page: page - 1,
        size: pageSize,
        sort: `${sortBy},${sortDir}`,
      }

      const res = await adminShareService.list(params)
      setShares(res.content)
      setTotalShares(res.totalElements)
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('errors.loadSharesFailed'))
    } finally {
      setLoadingShares(false)
    }
  }, [activeTab, filterValues, page, pageSize, sortBy, sortDir, t])

  // Fetch activities
  const fetchActivities = useCallback(async () => {
    try {
      setLoadingActivities(true)
      const params: AdminShareActivityFilterParams = {
        ...activityFilters,
        page: activityPage - 1,
        size: activityPageSize,
      }
      const res = await adminShareService.listActivityHistory(params)
      setActivities(res.content)
      setTotalActivities(res.totalElements)
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('errors.loadHistoryFailed'))
    } finally {
      setLoadingActivities(false)
    }
  }, [activityFilters, activityPage, activityPageSize, t])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  useEffect(() => {
    if (activeTab === 'HISTORY') {
      fetchActivities()
    } else {
      fetchShares()
    }
  }, [activeTab, fetchShares, fetchActivities])

  const handleTabChange = (key: string) => {
    setActiveTab(key as any)
    if (key !== 'HISTORY') {
      setPage(1)
    } else {
      setActivityPage(1)
    }
  }

  // Revoke action
  const handleRevokeConfirm = async (reason?: string) => {
    if (!selectedShare) return
    try {
      await adminShareService.revoke(selectedShare.shareId, reason)
      message.success(t('actions.revokeSuccess'))
      fetchShares()
      fetchStats()
      if (detailVisible && selectedShare) {
        const updated = await adminShareService.getDetail(selectedShare.shareId)
        setSelectedShare(updated)
      }
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('actions.revokeFailed'))
      throw err
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
      {/* 1. Breadcrumb */}
      <div style={{ padding: '8px 24px 0', background: '#FBFBFA' }}>
        <Breadcrumb
          items={[
            { title: t('breadcrumb.admin') },
            { title: t('breadcrumb.shares') },
          ]}
        />
      </div>

      {/* 2. Page Header with Design System styling */}
      <PageHeader
        title={t('pageTitle')}
        subtitle={t('pageSubtitle')}
        extra={
          <Button
            icon={<ReloadOutlined spin={loadingShares || loadingStats} />}
            onClick={() => {
              fetchShares()
              fetchStats()
            }}
          >
            {t('filters.refresh')}
          </Button>
        }
      />

      {/* 3. Main Body */}
      <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Stats Cards */}
        <AdminShareStatsCards stats={stats} loading={loadingStats} />

        {/* Tabs and Data */}
        <Card bordered style={{ borderRadius: 8, border: '1px solid #E2E8F0', background: '#FFFFFF' }} styles={{ body: { padding: '16px 20px' } }}>
          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            type="line"
            size="large"
            tabBarStyle={{ marginBottom: 16 }}
            items={[
              {
                key: 'ALL',
                label: (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                    <ShareAltOutlined style={{ fontSize: 15 }} />
                    {t('tabs.all')}
                  </span>
                ),
                children: (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <AdminShareFilterBar
                      values={filterValues}
                      showShareTypeFilter={true}
                      loading={loadingShares}
                      onFilter={(newVals) => {
                        setFilterValues(newVals)
                        setPage(1)
                      }}
                      onReset={() => {
                        setFilterValues({ status: 'ALL', shareType: 'ALL' })
                        setPage(1)
                      }}
                    />
                    <AdminShareTable
                      data={shares}
                      loading={loadingShares}
                      total={totalShares}
                      page={page}
                      pageSize={pageSize}
                      showShareTypeColumn={true}
                      onPageChange={(p, ps) => {
                        setPage(p)
                        setPageSize(ps)
                      }}
                      onSortChange={(by, dir) => {
                        setSortBy(by)
                        setSortDir(dir)
                        setPage(1)
                      }}
                      onViewDetail={(item) => {
                        setSelectedShare(item)
                        setDetailVisible(true)
                      }}
                      onRevoke={(item) => {
                        setSelectedShare(item)
                        setRevokeVisible(true)
                      }}
                    />
                  </div>
                ),
              },
              {
                key: 'ADMIN',
                label: (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                    <CrownOutlined style={{ fontSize: 15 }} />
                    {t('tabs.admin')}
                  </span>
                ),
                children: (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <AdminShareFilterBar
                      values={filterValues}
                      showShareTypeFilter={false}
                      loading={loadingShares}
                      onFilter={(newVals) => {
                        setFilterValues(newVals)
                        setPage(1)
                      }}
                      onReset={() => {
                        setFilterValues({ status: 'ALL', shareType: 'ALL' })
                        setPage(1)
                      }}
                    />
                    <AdminShareTable
                      data={shares}
                      loading={loadingShares}
                      total={totalShares}
                      page={page}
                      pageSize={pageSize}
                      showShareTypeColumn={false}
                      onPageChange={(p, ps) => {
                        setPage(p)
                        setPageSize(ps)
                      }}
                      onSortChange={(by, dir) => {
                        setSortBy(by)
                        setSortDir(dir)
                        setPage(1)
                      }}
                      onViewDetail={(item) => {
                        setSelectedShare(item)
                        setDetailVisible(true)
                      }}
                      onRevoke={(item) => {
                        setSelectedShare(item)
                        setRevokeVisible(true)
                      }}
                    />
                  </div>
                ),
              },
              {
                key: 'CLIENT',
                label: (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                    <UsergroupAddOutlined style={{ fontSize: 15 }} />
                    {t('tabs.client')}
                  </span>
                ),
                children: (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <AdminShareFilterBar
                      values={filterValues}
                      showShareTypeFilter={false}
                      loading={loadingShares}
                      onFilter={(newVals) => {
                        setFilterValues(newVals)
                        setPage(1)
                      }}
                      onReset={() => {
                        setFilterValues({ status: 'ALL', shareType: 'ALL' })
                        setPage(1)
                      }}
                    />
                    <AdminShareTable
                      data={shares}
                      loading={loadingShares}
                      total={totalShares}
                      page={page}
                      pageSize={pageSize}
                      showShareTypeColumn={false}
                      onPageChange={(p, ps) => {
                        setPage(p)
                        setPageSize(ps)
                      }}
                      onSortChange={(by, dir) => {
                        setSortBy(by)
                        setSortDir(dir)
                        setPage(1)
                      }}
                      onViewDetail={(item) => {
                        setSelectedShare(item)
                        setDetailVisible(true)
                      }}
                      onRevoke={(item) => {
                        setSelectedShare(item)
                        setRevokeVisible(true)
                      }}
                    />
                  </div>
                ),
              },
              {
                key: 'HISTORY',
                label: (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                    <HistoryOutlined style={{ fontSize: 15 }} />
                    {t('tabs.history')}
                  </span>
                ),
                children: (
                  <AdminShareActivityTable
                    data={activities}
                    loading={loadingActivities}
                    total={totalActivities}
                    page={activityPage}
                    pageSize={activityPageSize}
                    filters={activityFilters}
                    onPageChange={(p, ps) => {
                      setActivityPage(p)
                      setActivityPageSize(ps)
                    }}
                    onFilterChange={(newFilters) => {
                      setActivityFilters(newFilters)
                      setActivityPage(1)
                    }}
                    onResetFilters={() => {
                      setActivityFilters({})
                      setActivityPage(1)
                    }}
                  />
                ),
              },
            ]}
          />
        </Card>
      </div>

      {/* Detail Drawer */}
      <AdminShareDetailDrawer
        visible={detailVisible}
        share={selectedShare}
        onClose={() => setDetailVisible(false)}
        onRevoke={(share) => {
          setSelectedShare(share)
          setRevokeVisible(true)
        }}
      />

      {/* Revoke Confirmation Modal */}
      <AdminShareRevokeModal
        visible={revokeVisible}
        share={selectedShare}
        onClose={() => setRevokeVisible(false)}
        onConfirm={handleRevokeConfirm}
      />
    </div>
  )
}

export default AdminSharesPage
