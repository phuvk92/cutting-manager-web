import React, { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Drawer, Dropdown } from 'antd'
import type { MenuProps } from 'antd'
import {
  CreditCardOutlined,
  LogoutOutlined,
  MenuOutlined,
  BgColorsOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '@/stores/authStore'
import { useSessionHeartbeat } from '@/hooks/useSessionHeartbeat'
import { dealerService } from '@/services/dealers/dealerService'
import { dealerLogoService } from '@/services/dealers/dealerLogoService'
import { Dealer, DealerPackageResponse } from '@/types/dealer'
import dayjs from 'dayjs'

interface NavItem {
  key: string
  route: string
  matchPrefixes: string[]
  label: string
  icon: React.ReactNode
}

const NAV_GROUPS: Array<{ section: string; items: NavItem[] }> = [
  {
    section: 'XƯỞNG CỦA TÔI',
    items: [
      {
        key: 'dash',
        route: '/dashboard',
        matchPrefixes: ['/dashboard', '/dealer/overview'],
        label: 'Tổng quan',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="4" width="7" height="7" rx="1.5" />
            <rect x="13" y="4" width="7" height="4.5" rx="1.5" />
            <rect x="13" y="10.5" width="7" height="9.5" rx="1.5" />
            <rect x="4" y="13" width="7" height="7" rx="1.5" />
          </svg>
        ),
      },
      {
        key: 'jobs',
        route: '/dealer/cut-history',
        matchPrefixes: ['/dealer/cut-history', '/activity-history'],
        label: 'Lịch sử cắt',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 4.5h14v15H5z" />
            <path d="M8.5 9h7" />
            <path d="M8.5 12.5h7" />
            <path d="M8.5 16h4" />
          </svg>
        ),
      },
      {
        key: 'report',
        route: '/dealer/reports',
        matchPrefixes: ['/dealer/reports'],
        label: 'Báo cáo',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.5 19.5h15" />
            <path d="M7.5 16.5V10" />
            <path d="M12 16.5V5.5" />
            <path d="M16.5 16.5v-4" />
          </svg>
        ),
      },
    ],
  },
  {
    section: 'QUẢN LÝ',
    items: [
      {
        key: 'users',
        route: '/users',
        matchPrefixes: ['/users'],
        label: 'Thợ của xưởng',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9.5" cy="8.5" r="3.2" />
            <path d="M3.5 19.5c0-3.3 2.7-5 6-5s6 1.7 6 5" />
            <path d="M16 6.2a3 3 0 0 1 0 5.6" />
            <path d="M17.5 15c2 .6 3 2.1 3 4.5" />
          </svg>
        ),
      },
      {
        key: 'library',
        route: '/dealer/library',
        matchPrefixes: ['/dealer/library', '/admin/user-saved-files'],
        label: 'Kho mẫu riêng',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <ellipse cx="12" cy="6" rx="7.5" ry="3" />
            <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
            <path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
          </svg>
        ),
      },
    ],
  },
  {
    section: 'TÀI KHOẢN',
    items: [
      {
        key: 'plan',
        route: '/dealer/plan',
        matchPrefixes: ['/dealer/plan'],
        label: 'Gói cước của tôi',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="6" width="17" height="12" rx="2" />
            <path d="M3.5 10h17" />
            <path d="M7 14h4" />
          </svg>
        ),
      },
      {
        key: 'brand',
        route: '/dealer-settings',
        matchPrefixes: ['/dealer-settings', '/dealer/branding'],
        label: 'Nhận diện riêng',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5 20 8v8l-8 4.5L4 16V8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        ),
      },
      {
        key: 'me',
        route: '/profile',
        matchPrefixes: ['/profile'],
        label: 'Thông tin cá nhân',
        icon: (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A4945" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8.5" r="3.5" />
            <path d="M5 20c0-3.6 3.1-5.5 7-5.5s7 1.9 7 5.5" />
          </svg>
        ),
      },
    ],
  },
]

function getInitials(name?: string | null, fallback = 'PC'): string {
  const clean = (name || '').trim()
  if (!clean) return fallback
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}

export const DealerPortalLayout: React.FC = () => {
  useSessionHeartbeat()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout, fetchCurrentUser } = useAuthStore()

  useEffect(() => {
    if (user && !user.fullName) {
      fetchCurrentUser().catch(() => {})
    }
  }, [user, fetchCurrentUser])

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dealer, setDealer] = useState<Dealer | null>(null)
  const [pkg, setPkg] = useState<DealerPackageResponse | null>(null)
  const [logoBlobUrl, setLogoBlobUrl] = useState<string | null>(null)

  const loadDealerShell = useCallback(async () => {
    if (!user?.dealerId) {
      setDealer(null)
      setPkg(null)
      return
    }
    try {
      const [d, p] = await Promise.all([
        dealerService.getDealerById(user.dealerId),
        dealerService.getMyPackage(),
      ])
      setDealer(d)
      setPkg(p)
    } catch {
      // Fall back gracefully to authStore user dealer summary
    }
  }, [user?.dealerId])

  const loadDealerLogo = useCallback(async () => {
    if (!user?.dealerId) {
      setLogoBlobUrl(prev => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
      return
    }
    try {
      const meta = await dealerLogoService.getMyLogo()
      if (!meta.hasLogo) {
        setLogoBlobUrl(prev => {
          if (prev) URL.revokeObjectURL(prev)
          return null
        })
        return
      }
      const blob = await dealerLogoService.fetchMyLogoBlob({ version: meta.logoVersion })
      const nextUrl = URL.createObjectURL(blob)
      setLogoBlobUrl(prev => {
        if (prev) URL.revokeObjectURL(prev)
        return nextUrl
      })
    } catch {
      setLogoBlobUrl(prev => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
    }
  }, [user?.dealerId])

  useEffect(() => {
    loadDealerShell()
    loadDealerLogo()
  }, [loadDealerShell, loadDealerLogo])

  useEffect(() => {
    const onRefreshPkg = () => {
      loadDealerShell()
    }
    const onRefreshLogo = () => {
      loadDealerLogo()
    }
    window.addEventListener('dealer:refresh-package', onRefreshPkg)
    window.addEventListener('dealer:refresh-logo', onRefreshLogo)
    return () => {
      window.removeEventListener('dealer:refresh-package', onRefreshPkg)
      window.removeEventListener('dealer:refresh-logo', onRefreshLogo)
    }
  }, [loadDealerShell, loadDealerLogo])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const dealerName = dealer?.name || user?.dealerName || 'Chưa gán đại lý'
  const dealerCode = dealer?.code || user?.dealerCode || '—'
  const dealerInitials = getInitials(dealer?.name || user?.dealerName, 'DL')
  const userDisplayName = user?.fullName || user?.username || 'Đại lý'
  const userInitials = getInitials(user?.fullName || user?.username, 'DL')

  const planName = dealer?.plan || 'Cơ bản'
  const daysRemaining = pkg?.packageExpiryDate
    ? dayjs(pkg.packageExpiryDate).diff(dayjs().startOf('day'), 'day')
    : null

  const isPkgExpired = Boolean(pkg?.packageExpired ?? pkg?.expired)
  const isPkgActive = Boolean(
    pkg &&
      (pkg.packageActive ?? pkg.active ?? pkg.packageStatus === 'ACTIVE') &&
      !isPkgExpired
  )
  const usedSeats = pkg?.createdAccounts ?? null
  const maxSeats = pkg?.maxAccounts ?? null
  const seatPercent =
    usedSeats !== null && maxSeats !== null && maxSeats > 0
      ? Math.min(100, Math.round((usedSeats / maxSeats) * 100))
      : 0

  const isRouteActive = (item: NavItem) => {
    if (item.route === '/dashboard' && (location.pathname === '/' || location.pathname === '/dashboard')) {
      return true
    }
    return item.matchPrefixes.some(p => location.pathname.startsWith(p))
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'summary',
      disabled: true,
      label: (
        <div style={{ padding: '4px 2px', minWidth: 190 }}>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: '#1B1B19' }}>{userDisplayName}</div>
          <div style={{ fontSize: 11, color: '#6E6D68', fontFamily: "'IBM Plex Mono', monospace" }}>
            @{user?.username}
          </div>
          <div style={{ fontSize: 11, color: '#8A8983', marginTop: 2 }}>{dealerName}</div>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Thông tin cá nhân',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'plan',
      icon: <CreditCardOutlined />,
      label: 'Gói cước của tôi',
      onClick: () => navigate('/dealer/plan'),
    },
    {
      key: 'branding',
      icon: <BgColorsOutlined />,
      label: 'Nhận diện riêng',
      onClick: () => navigate('/dealer-settings'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      danger: true,
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      onClick: handleLogout,
    },
  ]

  const renderSidebarBody = (onItemClick?: () => void) => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {NAV_GROUPS.map((group, groupIdx) => (
        <React.Fragment key={group.section}>
          <div
            style={{
              padding: groupIdx === 0 ? '14px 16px 6px' : '16px 16px 6px',
              font: "600 10px 'IBM Plex Sans', sans-serif",
              letterSpacing: '0.1em',
              color: '#A3A29C',
            }}
          >
            {group.section}
          </div>
          {group.items.map(item => {
            const active = isRouteActive(item)
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  navigate(item.route)
                  onItemClick?.()
                }}
                className={active ? 'pcut-dp-nav-btn pcut-dp-nav-btn-active' : 'pcut-dp-nav-btn'}
                style={{
                  borderLeft: active ? '3px solid #7C3AED' : '3px solid transparent',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', flex: 'none' }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </React.Fragment>
      ))}

      {/* License Seat Footer Widget */}
      <div
        style={{
          marginTop: 'auto',
          padding: '12px 16px',
          borderTop: '1px solid #E4E3DE',
        }}
      >
        <div style={{ font: "400 10.5px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
          Ghế license
        </div>
        <div
          style={{
            marginTop: 5,
            height: 5,
            borderRadius: 3,
            background: '#EDEBE6',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${seatPercent}%`,
              height: 5,
              borderRadius: 3,
              background: usedSeats !== null && maxSeats !== null && usedSeats >= maxSeats ? '#C2452D' : '#7C3AED',
              transition: 'width 0.2s ease',
            }}
          />
        </div>
        <div
          style={{
            marginTop: 5,
            font: "500 11px 'IBM Plex Mono', monospace",
            color: '#35342F',
          }}
        >
          {usedSeats !== null && maxSeats !== null ? `${usedSeats} / ${maxSeats} đang dùng` : 'Chưa có dữ liệu'}
        </div>
      </div>
    </div>
  )

  return (
    <div
      className="pcut-dealer-layout"
      style={{
        height: '100vh',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#F4F3F0',
        color: '#1B1B19',
        overflow: 'hidden',
      }}
    >
      {/* ══ TOPBAR (54px) ══ */}
      <header
        className="pcut-dealer-topbar"
        style={{
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          height: 54,
          padding: '0 20px',
          background: '#FBFBFA',
          borderBottom: '1px solid #D8D7D2',
        }}
      >
        <button
          type="button"
          className="pcut-mobile-menu-btn"
          aria-label="Mở menu điều hướng"
          onClick={() => setMobileMenuOpen(true)}
          style={{
            border: '1px solid #D8D7D2',
            borderRadius: 5,
            background: '#FFFFFF',
            width: 30,
            height: 30,
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#35342F',
          }}
        >
          <MenuOutlined />
        </button>

        {/* PCUT Brand */}
        <div
          onClick={() => navigate('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', flex: 'none' }}
        >
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
            <rect x="1.2" y="1.2" width="29.6" height="29.6" rx="7" stroke="#7C3AED" strokeWidth="2.4" />
            <path d="M9 21.5 16 9l7 12.5" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12.2 17h7.6" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="2.4 3" />
          </svg>
          <span style={{ font: "600 15px 'IBM Plex Sans', sans-serif", letterSpacing: '-0.01em', color: '#1B1B19' }}>
            PCUT
          </span>
        </div>

        <span style={{ width: 1, height: 20, background: '#E4E3DE', flex: 'none' }} />

        {/* Dealer Identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {logoBlobUrl ? (
            <img
              src={logoBlobUrl}
              alt={dealerName}
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                objectFit: 'contain',
                border: '1px solid #E4E3DE',
                background: '#FFFFFF',
                flex: 'none',
              }}
            />
          ) : (
            <span
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                background: '#2563C9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                font: "600 9.5px 'IBM Plex Sans', sans-serif",
                color: '#FFFFFF',
                flex: 'none',
              }}
            >
              {dealerInitials}
            </span>
          )}
          <span
            title={dealerName}
            style={{
              font: "500 12.5px 'IBM Plex Sans', sans-serif",
              color: '#1B1B19',
              maxWidth: 220,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {dealerName}
          </span>
          <span
            className="pcut-header-badge"
            title={dealerCode}
            style={{
              font: "400 11px 'IBM Plex Mono', monospace",
              color: '#8A8983',
              maxWidth: 110,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 'none',
            }}
          >
            {dealerCode}
          </span>
        </div>

        {/* Right Controls */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
          <button
            type="button"
            className="pcut-header-badge"
            onClick={() => navigate('/dealer/plan')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '5px 10px',
              whiteSpace: 'nowrap',
              flex: 'none',
              background: !user?.dealerId
                ? '#FBF0DF'
                : pkg && (isPkgExpired || !isPkgActive)
                  ? '#FAE7E3'
                  : '#F6F4FD',
              border: !user?.dealerId
                ? '1px solid #EAD1A6'
                : pkg && (isPkgExpired || !isPkgActive)
                  ? '1px solid #F2C6BD'
                  : '1px solid #DDD2FA',
              borderRadius: 5,
              cursor: 'pointer',
            }}
          >
            {!user?.dealerId ? (
              <span style={{ font: "500 11px 'IBM Plex Sans', sans-serif", color: '#8A5A12' }}>
                Chưa gán đại lý
              </span>
            ) : isPkgExpired ? (
              <span style={{ font: "500 11px 'IBM Plex Sans', sans-serif", color: '#A93823' }}>
                Gói {planName} · Đã hết hạn
              </span>
            ) : pkg && !isPkgActive ? (
              <span style={{ font: "500 11px 'IBM Plex Sans', sans-serif", color: '#A93823' }}>
                Gói {planName} · {pkg.packageStatus}
              </span>
            ) : (
              <>
                <span style={{ font: "400 11px 'IBM Plex Sans', sans-serif", color: '#5B2BB0' }}>
                  Gói {planName} ·{' '}
                  {daysRemaining !== null ? 'còn' : pkg ? 'đang hiệu lực' : '...'}
                </span>
                {daysRemaining !== null && (
                  <span style={{ font: "500 11px 'IBM Plex Mono', monospace", color: '#5B2BB0' }}>
                    {Math.max(0, daysRemaining)} ngày
                  </span>
                )}
              </>
            )}
          </button>

          <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
            <button
              type="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                padding: '5px 10px 5px 5px',
                background: '#FFFFFF',
                border: '1px solid #D8D7D2',
                borderRadius: 20,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flex: 'none',
              }}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={userDisplayName}
                  style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: '#35342F',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    font: "500 10.5px 'IBM Plex Sans', sans-serif",
                    color: '#FFFFFF',
                  }}
                >
                  {userInitials}
                </span>
              )}
              <span
                className="pcut-header-badge"
                style={{ font: "500 11.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}
              >
                {userDisplayName}
              </span>
            </button>
          </Dropdown>
        </div>
      </header>

      {/* ══ BODY (SIDEBAR + CONTENT) ══ */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <aside
          className="pcut-desktop-sidebar pcut-dealer-sidebar"
          style={{
            width: 214,
            flex: 'none',
            display: 'flex',
            flexDirection: 'column',
            background: '#FBFBFA',
            borderRight: '1px solid #D8D7D2',
            overflowY: 'auto',
          }}
        >
          {renderSidebarBody()}
        </aside>

        <main
          className="pcut-dealer-main"
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            background: '#F4F3F0',
            overflowY: 'auto',
          }}
        >
          <Outlet />
        </main>
      </div>

      <Drawer
        title="Menu Dealer Portal"
        placement="left"
        width={240}
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        styles={{ body: { padding: 0, background: '#FBFBFA' } }}
      >
        {renderSidebarBody(() => setMobileMenuOpen(false))}
      </Drawer>
    </div>
  )
}
