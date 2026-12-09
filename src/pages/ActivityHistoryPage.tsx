import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Space, Tabs } from 'antd'
import {
  DashboardOutlined,
  DesktopOutlined,
  FileImageOutlined,
  HistoryOutlined,
  PictureOutlined,
  ScissorOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/common/PageHeader'
import { ActivityTabKey, User } from '@/types/activityHistory'
import { activityHistoryService } from '@/services/activityHistory/activityHistoryService'
import {
  ActivityPermissionGuard,
  isTabAllowedForRole,
  useActivityScope,
} from '@/features/activityHistory/ActivityPermissionGuard'
import { ActivityOverview } from '@/features/activityHistory/ActivityOverview'
import { ActivityHistoryTable } from '@/features/activityHistory/ActivityHistoryTable'
import { SvgAccessHistoryTable } from '@/features/activityHistory/SvgAccessHistoryTable'
import { CreditTransactionTable } from '@/features/activityHistory/CreditTransactionTable'
import { LoginDeviceActivityTable } from '@/features/activityHistory/LoginDeviceActivityTable'
import { DealerLogoHistoryTable } from '@/features/activityHistory/DealerLogoHistoryTable'
import { UserActivityDrawer } from '@/features/activityHistory/UserActivityPanel'

const VALID_TABS: ActivityTabKey[] = ['overview', 'all', 'svg', 'transactions', 'logins', 'logo']

export const ActivityHistoryPage: React.FC = () => {
  const { t } = useTranslation('activityHistory')
  const { tab } = useParams<{ tab?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const scope = useActivityScope()

  const rawTab = (tab as ActivityTabKey) || 'overview'
  const activeTab: ActivityTabKey = VALID_TABS.includes(rawTab) ? rawTab : 'overview'

  const initialUsername = searchParams.get('username') || undefined
  const initialUserIdParam = searchParams.get('userId')
  const initialUserId = initialUserIdParam ? Number(initialUserIdParam) : undefined
  const initialDealerIdParam = searchParams.get('dealerId')
  const initialDealerId =
    scope?.role === 'ADMIN' && initialDealerIdParam ? Number(initialDealerIdParam) : undefined

  const [userDrawerOpen, setUserDrawerOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  useEffect(() => {
    if (scope && !isTabAllowedForRole(activeTab, scope.role)) {
      navigate('/activity-history/overview', { replace: true })
    }
  }, [scope, activeTab, navigate])

  const handleOpenUserDrawer = async (username: string, userId?: number | null) => {
    if (!scope) return
    if (userId) {
      setSelectedUser({
        id: userId,
        username,
        email: '',
        role: 'USER',
        enabled: true,
        createdAt: '',
        updatedAt: '',
      })
      setUserDrawerOpen(true)
      return
    }
    try {
      const page = await activityHistoryService.getUsersActivity(scope, {
        search: username,
        page: 0,
        size: 5,
      })
      const exact =
        (page.content || []).find(u => u.username.toLowerCase() === username.toLowerCase()) ||
        (page.content || [])[0]
      if (exact) {
        setSelectedUser(exact)
        setUserDrawerOpen(true)
      }
    } catch {
      // Ignore lookup error
    }
  }

  const handleSelectDealer = (dealerId: number) => {
    if (scope?.role !== 'ADMIN') return
    const next = new URLSearchParams(searchParams)
    next.set('dealerId', String(dealerId))
    setSearchParams(next)
  }

  const handleTabChange = (nextTab: string) => {
    const query = searchParams.toString()
    navigate(`/activity-history/${nextTab}${query ? `?${query}` : ''}`)
  }

  const isAdmin = scope?.role === 'ADMIN'

  const tabItems = [
    {
      key: 'overview',
      label: (
        <Space size={6}>
          <DashboardOutlined />
          <span>{t('tabs.overview')}</span>
        </Space>
      ),
      children: scope ? (
        <ActivityOverview
          scope={scope}
          onSelectUsername={username => handleOpenUserDrawer(username)}
        />
      ) : null,
    },
    ...(isAdmin
      ? [
          {
            key: 'all',
            label: (
              <Space size={6}>
                <HistoryOutlined />
                <span>{t('tabs.all')}</span>
              </Space>
            ),
            children: scope ? (
              <ActivityHistoryTable
                scope={scope}
                initialUsername={initialUsername}
                initialUserId={initialUserId}
                initialDealerId={initialDealerId}
                onSelectUsername={handleOpenUserDrawer}
                onSelectDealer={handleSelectDealer}
              />
            ) : null,
          },
        ]
      : []),
    {
      key: 'svg',
      label: (
        <Space size={6}>
          <FileImageOutlined />
          <span>{t('tabs.svg')}</span>
        </Space>
      ),
      children: scope ? (
        <SvgAccessHistoryTable
          scope={scope}
          initialUsername={initialUsername}
          initialUserId={initialUserId}
          initialDealerId={initialDealerId}
          hideDealerFilter={!isAdmin}
          onSelectUsername={handleOpenUserDrawer}
          onSelectDealer={handleSelectDealer}
        />
      ) : null,
    },
    ...(isAdmin
      ? [
          {
            key: 'transactions',
            label: (
              <Space size={6}>
                <ScissorOutlined />
                <span>{t('tabs.transactions')}</span>
              </Space>
            ),
            children: scope ? (
              <CreditTransactionTable
                scope={scope}
                initialUsername={initialUsername}
                initialUserId={initialUserId}
                initialDealerId={initialDealerId}
                onSelectUsername={handleOpenUserDrawer}
                onSelectDealer={handleSelectDealer}
              />
            ) : null,
          },
        ]
      : []),
    {
      key: 'logins',
      label: (
        <Space size={6}>
          <DesktopOutlined />
          <span>{t('tabs.logins')}</span>
        </Space>
      ),
      children: scope ? (
        <LoginDeviceActivityTable
          scope={scope}
          initialUsername={initialUsername}
          initialDealerId={initialDealerId}
          hideDealerFilter={!isAdmin}
          onSelectUsername={handleOpenUserDrawer}
          onSelectDealer={handleSelectDealer}
        />
      ) : null,
    },
    {
      key: 'logo',
      label: (
        <Space size={6}>
          <PictureOutlined />
          <span>{t('tabs.logo')}</span>
        </Space>
      ),
      children: scope ? (
        <DealerLogoHistoryTable
          scope={scope}
          initialDealerId={initialDealerId}
          hideDealerFilter={!isAdmin}
        />
      ) : null,
    },
  ]

  return (
    <ActivityPermissionGuard requiredTab={activeTab}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, background: '#F8FAFC' }}>
        <PageHeader
          title={t('title')}
          subtitle={isAdmin ? t('subtitleAdmin') : t('subtitleDealer')}
        />
        <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            items={tabItems}
            type="line"
            size="middle"
          />
        </div>

        <UserActivityDrawer
          open={userDrawerOpen}
          scope={scope}
          user={selectedUser}
          onClose={() => setUserDrawerOpen(false)}
          onOpenFullHistory={u => {
            setUserDrawerOpen(false)
            const targetTab = isAdmin ? 'all' : 'svg'
            navigate(`/activity-history/${targetTab}?username=${encodeURIComponent(u.username)}&userId=${u.id}`)
          }}
        />
      </div>
    </ActivityPermissionGuard>
  )
}
