import React from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/common/PageHeader'
import { DashboardOverview } from '@/features/dashboard/DashboardOverview'
import { DealerDashboardPage } from '@/pages/dealer/DealerDashboardPage'
import { useAuthStore } from '@/stores/authStore'

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation(['dashboard'])
  const { user } = useAuthStore()

  if (user?.role === 'AGENT') {
    return <DealerDashboardPage />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, background: '#F8FAFC', minHeight: '100%' }}>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
      />
      <div style={{ padding: '20px 24px', flex: 1 }}>
        <DashboardOverview />
      </div>
    </div>
  )
}
