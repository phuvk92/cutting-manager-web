import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { MainLayout } from '@/layouts/MainLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { ProtectedRoute } from './ProtectedRoute'
import { LoadingState } from '@/components/common/LoadingState'
import { useAuthStore } from '@/stores/authStore'

const LoginPage = lazy(() => import('@/pages/LoginPage').then(m => ({ default: m.LoginPage })))
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then(m => ({ default: m.DashboardPage })))
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then(m => ({ default: m.ProfilePage })))
const CategoriesPage = lazy(() => import('@/pages/CategoriesPage').then(m => ({ default: m.CategoriesPage })))
const PartLibraryCategoriesPage = lazy(() => import('@/pages/PartLibraryCategoriesPage').then(m => ({ default: m.PartLibraryCategoriesPage })))
const SvgPage = lazy(() => import('@/pages/SvgPage').then(m => ({ default: m.SvgPage })))
const UserSavedFilesPage = lazy(() => import('@/pages/UserSavedFilesPage').then(m => ({ default: m.UserSavedFilesPage })))
const UsersPage = lazy(() => import('@/pages/UsersPage').then(m => ({ default: m.UsersPage })))
const AdminSharesPage = lazy(() => import('@/pages/AdminSharesPage').then(m => ({ default: m.AdminSharesPage })))
const ActivityHistoryPage = lazy(() => import('@/pages/ActivityHistoryPage').then(m => ({ default: m.ActivityHistoryPage })))
const DealersPage = lazy(() => import('@/pages/DealersPage').then(m => ({ default: m.DealersPage })))
const DealerSettingsPage = lazy(() => import('@/pages/DealerSettingsPage').then(m => ({ default: m.DealerSettingsPage })))
const DealerCutHistoryPage = lazy(() => import('@/pages/dealer/DealerCutHistoryPage').then(m => ({ default: m.DealerCutHistoryPage })))
const DealerReportsPage = lazy(() => import('@/pages/dealer/DealerReportsPage').then(m => ({ default: m.DealerReportsPage })))
const DealerLibraryPage = lazy(() => import('@/pages/dealer/DealerLibraryPage').then(m => ({ default: m.DealerLibraryPage })))
const DealerPlanPage = lazy(() => import('@/pages/dealer/DealerPlanPage').then(m => ({ default: m.DealerPlanPage })))
const SessionsPage = lazy(() => import('@/pages/SessionsPage').then(m => ({ default: m.SessionsPage })))
const BulkUploadPage = lazy(() => import('@/pages/BulkUploadPage').then(m => ({ default: m.BulkUploadPage })))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })))
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage').then(m => ({ default: m.ForbiddenPage })))

export const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuthStore()

  return (
    <Suspense fallback={<LoadingState tip="Đang tải giao diện..." minHeight="80vh" />}>
      <Routes>
        {/* Public Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
          />
        </Route>

        {/* Protected Routes inside MainLayout */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Admin, Agent, and User routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'AGENT', 'USER']} />}>
              <Route path="/admin/user-saved-files" element={<UserSavedFilesPage />} />
            </Route>

            {/* Admin and Agent routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'AGENT']} />}>
              <Route path="/users" element={<UsersPage />} />
              <Route path="/activity-history" element={<Navigate to="/activity-history/overview" replace />} />
              <Route path="/activity-history/svg" element={<Navigate to="/activity-history/overview" replace />} />
              <Route path="/activity-history/logo" element={<Navigate to="/activity-history/overview" replace />} />
              <Route path="/activity-history/:tab" element={<ActivityHistoryPage />} />
            </Route>

            {/* Agent (Dealer Portal) only routes */}
            <Route element={<ProtectedRoute allowedRoles={['AGENT']} />}>
              <Route path="/dealer/overview" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dealer/cut-history" element={<DealerCutHistoryPage />} />
              <Route path="/dealer/reports" element={<DealerReportsPage />} />
              <Route path="/dealer/library" element={<DealerLibraryPage />} />
              <Route path="/dealer/plan" element={<DealerPlanPage />} />
              <Route path="/dealer/branding" element={<DealerSettingsPage />} />
              <Route path="/dealer-settings" element={<DealerSettingsPage />} />
            </Route>

            {/* Admin only routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/dealers" element={<DealersPage />} />
              <Route path="/sessions" element={<SessionsPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/admin/part-library/categories" element={<PartLibraryCategoriesPage />} />
              <Route path="/admin/part-files/categories" element={<Navigate to="/admin/part-library/categories" replace />} />
              <Route path="/svg" element={<SvgPage />} />
              <Route path="/bulk-upload" element={<BulkUploadPage />} />
              <Route path="/audit" element={<Navigate to="/activity-history/all" replace />} />
              <Route path="/admin/shares" element={<AdminSharesPage />} />
            </Route>

            <Route path="/forbidden" element={<ForbiddenPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
