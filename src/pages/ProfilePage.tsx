import React from 'react'
import { AdminProfilePage } from '@/features/profile/AdminProfilePage'
import { DealerProfilePage } from '@/pages/dealer/DealerProfilePage'
import { useAuthStore } from '@/stores/authStore'

export const ProfilePage: React.FC = () => {
  const { user } = useAuthStore()
  if (user?.role === 'AGENT') {
    return <DealerProfilePage />
  }
  return <AdminProfilePage />
}
