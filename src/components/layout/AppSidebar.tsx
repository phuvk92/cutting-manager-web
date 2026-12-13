import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/authStore'

interface AppSidebarProps {
  className?: string
  onNavigate?: () => void
  style?: React.CSSProperties
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  className = 'pcut-desktop-sidebar',
  onNavigate,
  style,
}) => {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation('nav')
  const { user } = useAuthStore()

  const path = location.pathname
  const isAdmin = user?.role === 'ADMIN'
  const isAgent = user?.role === 'AGENT'
  const isUser = user?.role === 'USER'
  const isAgentOrAdmin = isAdmin || isAgent

  const isCurrent = (route: string) => {
    if (route === '/dashboard') return path === '/dashboard' || path === '/'
    return path.startsWith(route)
  }

  const handleNavClick = (route: string) => {
    navigate(route)
    if (onNavigate) {
      onNavigate()
    }
  }

  const renderNavBtn = (route: string, label: string, icon: React.ReactNode, visible = true) => {
    if (!visible) return null
    const active = isCurrent(route)

    return (
      <button
        key={route}
        onClick={() => handleNavClick(route)}
        className={active ? 'pcut-menu-item-active' : 'pcut-menu-item'}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '9px 18px',
          border: 0,
          borderLeft: active ? '3px solid #2563EB' : '3px solid transparent',
          background: active ? '#EFF6FF' : 'transparent',
          cursor: 'pointer',
          font: active ? "600 13px 'IBM Plex Sans', sans-serif" : "500 13px 'IBM Plex Sans', sans-serif",
          color: active ? '#2563EB' : '#475569',
          textAlign: 'left',
          width: '100%',
          transition: 'all 0.15s ease-in-out',
        }}
      >
        <span
          style={{
            color: active ? '#2563EB' : '#64748B',
            display: 'flex',
            alignItems: 'center',
            transition: 'color 0.15s ease',
          }}
        >
          {icon}
        </span>
        <span>{label}</span>
      </button>
    )
  }

  return (
    <aside
      className={className}
      style={{
        width: 224,
        flex: 'none',
        display: 'flex',
        flexDirection: 'column',
        background: '#FFFFFF',
        borderRight: '1px solid #E5E7EB',
        overflowY: 'auto',
        minHeight: 'calc(100vh - 56px)',
        ...style,
      }}
    >
      {/* ── TỔNG QUAN ── */}
      <div
        style={{
          padding: '16px 18px 6px',
          font: "600 11px 'IBM Plex Sans', sans-serif",
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#94A3B8',
        }}
      >
        {t('sections.overview')}
      </div>
      {renderNavBtn(
        '/dashboard',
        t('items.dashboard'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="4.5" rx="1.5" />
          <rect x="13" y="10.5" width="7" height="9.5" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" />
        </svg>
      )}

      {/* ── NỀN TẢNG & TÀI KHOẢN ── */}
      <div
        style={{
          padding: '18px 18px 6px',
          font: "600 11px 'IBM Plex Sans', sans-serif",
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#94A3B8',
        }}
      >
        {t('sections.platform')}
      </div>
      {renderNavBtn(
        '/dealers',
        t('items.dealers'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 20V9l8-5 8 5v11" />
          <path d="M9.5 20v-6h5v6" />
        </svg>,
        isAdmin
      )}
      {renderNavBtn(
        '/users',
        t('items.users'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9.5" cy="8.5" r="3.2" />
          <path d="M3.5 19.5c0-3.3 2.7-5 6-5s6 1.7 6 5" />
          <path d="M16 6.2a3 3 0 0 1 0 5.6" />
          <path d="M17.5 15c2 .6 3 2.1 3 4.5" />
        </svg>,
        isAgentOrAdmin
      )}
      {renderNavBtn(
        '/sessions',
        t('items.sessions'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3.5" y="5" width="17" height="11" rx="2" />
          <path d="M8 19.5h8" />
          <path d="M12 16v3.5" />
        </svg>,
        isAdmin
      )}
      {renderNavBtn(
        '/admin/shares',
        t('items.shareManagement'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>,
        isAdmin
      )}
      {renderNavBtn(
        '/dealer-settings',
        t('items.dealerSettings'),
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 18" />
        </svg>,
        isAgent
      )}

      {/* ── LỊCH SỬ HOẠT ĐỘNG ── */}
      {isAgentOrAdmin && (
        <>
          <div
            style={{
              padding: '18px 18px 6px',
              font: "600 11px 'IBM Plex Sans', sans-serif",
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#94A3B8',
            }}
          >
            {t('sections.activityHistory')}
          </div>
          {renderNavBtn(
            '/activity-history/overview',
            t('items.activityOverview'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3v18h18" />
              <path d="M7 15l4-4 4 3 5-6" />
            </svg>,
            isAgentOrAdmin
          )}
          {renderNavBtn(
            '/activity-history/all',
            t('items.activityAll'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>,
            isAdmin
          )}
          {renderNavBtn(
            '/activity-history/svg',
            t('items.activitySvg'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>,
            isAgentOrAdmin
          )}
          {renderNavBtn(
            '/activity-history/transactions',
            t('items.activityTransactions'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <line x1="20" y1="4" x2="8.12" y2="15.88" />
              <line x1="14.47" y1="14.48" x2="20" y2="20" />
            </svg>,
            isAgentOrAdmin
          )}
          {renderNavBtn(
            '/activity-history/logins',
            t('items.activityLogins'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="13" rx="2" />
              <path d="M8 20h8" />
              <path d="M12 17v3" />
            </svg>,
            isAgentOrAdmin
          )}
          {renderNavBtn(
            '/activity-history/logo',
            t('items.activityLogo'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 18" />
            </svg>,
            isAgentOrAdmin
          )}
        </>
      )}

      {/* ── DATA CENTER ── */}
      {(isAgentOrAdmin || isUser) && (
        <>
          <div
            style={{
              padding: '18px 18px 6px',
              font: "600 11px 'IBM Plex Sans', sans-serif",
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#94A3B8',
            }}
          >
            {t('sections.dataCenter')}
          </div>
          {isAdmin && renderNavBtn(
            '/categories',
            t('items.categories'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
              <circle cx="7" cy="17" r="2" />
              <path d="M9 17h6" />
              <circle cx="17" cy="17" r="2" />
            </svg>
          )}
          {isAdmin && renderNavBtn(
            '/svg',
            t('items.svg'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="12" cy="6" rx="7.5" ry="3" />
              <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
              <path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
            </svg>
          )}
          {isAdmin && renderNavBtn(
            '/admin/part-library/categories',
            t('items.partLibraryCategories'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h16M4 12h16M4 18h7" />
              <rect x="15" y="15" width="6" height="6" rx="1" />
            </svg>
          )}
          {(isAdmin || isAgent || isUser) && renderNavBtn(
            '/admin/user-saved-files',
            t('items.savedFiles'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
          )}
          {isAdmin && renderNavBtn(
            '/bulk-upload',
            t('items.bulkUpload'),
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 16V5" />
              <path d="M7.5 9.5 12 5l4.5 4.5" />
              <path d="M4.5 19.5h15" />
            </svg>
          )}
        </>
      )}

      {/* ── MÁY CHỦ TRẠNG THÁI (STATUS FOOTER) ── */}
      <div style={{ marginTop: 'auto', padding: '14px 18px', borderTop: '1px solid #E5E7EB', background: '#F8FAFC' }}>
        <div style={{ font: "500 11px 'IBM Plex Sans', sans-serif", color: '#64748B' }}>{t('serverStatus.title')}</div>
        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 7 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#16A34A',
              boxShadow: '0 0 6px rgba(22, 163, 74, 0.4)',
            }}
          />
          <span style={{ font: "500 12px 'IBM Plex Mono', monospace", color: '#111827' }}>
            {t('serverStatus.text')}
          </span>
        </div>
      </div>
    </aside>
  )
}
