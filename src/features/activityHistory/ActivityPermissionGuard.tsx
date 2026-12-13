import React from 'react'
import { Alert, Result, Button } from 'antd'
import { LockOutlined, InfoCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/authStore'
import { ActivityScope, ActivityTabKey } from '@/types/activityHistory'

export function useActivityScope(): ActivityScope | null {
  const user = useAuthStore(s => s.user)
  if (!user) return null
  return {
    role: user.role,
    userId: user.id,
    username: user.username,
    dealerId: user.dealerId,
    dealerName: user.dealerName,
    dealerCode: user.dealerCode,
  }
}

export function isTabAllowedForRole(tab: ActivityTabKey, role?: string): boolean {
  if (role === 'ADMIN') {
    return ['overview', 'all', 'svg', 'transactions', 'logins', 'logo'].includes(tab)
  }
  if (role === 'AGENT') {
    // Tabs backed by tenant-isolated Backend APIs (V2 cut history, V2 saved files, users/devices, dealer logo history, overview)
    return ['overview', 'svg', 'transactions', 'logins', 'logo'].includes(tab)
  }
  return false
}

interface ActivityPermissionGuardProps {
  requiredTab?: ActivityTabKey
  children: React.ReactNode
}

export const ActivityPermissionGuard: React.FC<ActivityPermissionGuardProps> = ({
  requiredTab = 'overview',
  children,
}) => {
  const { t } = useTranslation(['activityHistory', 'common'])
  const navigate = useNavigate()
  const scope = useActivityScope()

  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'AGENT')) {
    return (
      <Result
        status="403"
        icon={<LockOutlined style={{ color: '#DC2626' }} />}
        title="403 — Không có quyền truy cập"
        subTitle="Chỉ tài khoản Quản trị viên (Admin) hoặc Đại lý (Dealer) mới được phép truy cập module Lịch sử hoạt động."
        extra={
          <Button type="primary" onClick={() => navigate('/dashboard')}>
            Quay lại Bảng tổng quan
          </Button>
        }
      />
    )
  }

  if (!isTabAllowedForRole(requiredTab, scope.role)) {
    return (
      <Alert
        type="warning"
        showIcon
        icon={<LockOutlined />}
        message="Chức năng không khả dụng trong phạm vi Đại lý"
        description={t('blockers.dealerNote')}
        style={{ background: '#FFFBEB', borderColor: '#FDE68A', borderRadius: 8 }}
      />
    )
  }

  return <>{children}</>
}

export const ActivityBlockerBanner: React.FC<{ role: 'ADMIN' | 'AGENT' | 'USER' }> = ({ role }) => {
  const { t } = useTranslation('activityHistory')
  return (
    <Alert
      type="info"
      showIcon
      icon={<InfoCircleOutlined style={{ color: '#2563EB' }} />}
      message={<span style={{ fontWeight: 600, color: '#111827' }}>{t('blockers.title')}</span>}
      description={
        <span style={{ color: '#475569', fontSize: 12.5 }}>
          {role === 'ADMIN' ? t('blockers.adminNote') : t('blockers.dealerNote')}
        </span>
      }
      style={{
        background: '#F8FAFC',
        border: '1px solid #E5E7EB',
        borderRadius: 8,
      }}
    />
  )
}
