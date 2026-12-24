import React from 'react'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { CutHistoryPanel } from '@/features/activityHistory/CutHistoryPanel'
import { useActivityScope } from '@/features/activityHistory/ActivityPermissionGuard'
import { useAuthStore } from '@/stores/authStore'

export const DealerCutHistoryPage: React.FC = () => {
  const scope = useActivityScope()
  const { user } = useAuthStore()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader
        title="Lịch sử cắt"
        subtitle="Nhật ký job do app thợ đẩy về, gom theo ngày"
      />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {!user?.dealerId || !scope ? (
          <DealerNotLinkedNotice />
        ) : (
          <CutHistoryPanel
            scope={scope}
            hideHeader={true}
            hideDealerFilter={true}
            hideQuotaLedgerSubTab={true}
            dealerPortalCompact={true}
          />
        )}
      </div>
    </div>
  )
}
