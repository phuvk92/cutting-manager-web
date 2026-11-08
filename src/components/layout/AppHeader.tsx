import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Dropdown, Typography, Drawer } from 'antd'
import type { MenuProps } from 'antd'
import {
  LogoutOutlined,
  MenuOutlined,
  UserOutlined,
  SettingOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { useAuthStore } from '@/stores/authStore'
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher'
import { AppSidebar } from '@/components/layout/AppSidebar'
import pcutLogo from '/pcut-logo.png'

const { Text } = Typography

export const AppHeader: React.FC = () => {
  const { t } = useTranslation(['nav', 'common'])
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const roleNameMap: Record<string, string> = {
    ADMIN: t('roles.ADMIN', { ns: 'common' }),
    AGENT: t('roles.AGENT', { ns: 'common' }),
    USER: t('roles.USER', { ns: 'common' }),
  }

  const userRoleDisplay = user?.role ? roleNameMap[user.role] || user.role : t('roles.ADMIN', { ns: 'common' })
  const userInitials = (user?.username?.substring(0, 2) || 'PC').toUpperCase()

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'user-info',
      label: (
        <div style={{ padding: '8px 6px', minWidth: 200 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user?.username}
                style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: 12.5,
                  color: '#FFFFFF',
                }}
              >
                {userInitials}
              </span>
            )}
            <div style={{ overflow: 'hidden' }}>
              <Text strong style={{ display: 'block', fontSize: 13, color: '#111827', lineHeight: 1.3 }}>
                {user?.fullName || user?.username}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email || 'admin@example.com'}
              </Text>
            </div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '1px 6px',
                borderRadius: 4,
                fontSize: 10.5,
                fontWeight: 600,
                background: '#EFF6FF',
                color: '#2563EB',
                border: '1px solid #DBEAFE',
              }}
            >
              {userRoleDisplay}
            </span>
            <span style={{ fontSize: 11, color: '#16A34A', fontWeight: 500 }}>
              ● {t('userMenu.activeStatus', { ns: 'nav', defaultValue: 'Đang hoạt động' })}
            </span>
          </div>
        </div>
      ),
      disabled: true,
    },
    {
      type: 'divider',
    },
    {
      key: 'profile',
      icon: <UserOutlined style={{ color: '#2563EB', fontSize: 14 }} />,
      label: <span style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>{t('userMenu.profile', { ns: 'nav', defaultValue: 'Hồ sơ cá nhân' })}</span>,
      onClick: () => navigate('/profile?tab=profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined style={{ color: '#475569', fontSize: 14 }} />,
      label: <span style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>{t('userMenu.settings', { ns: 'nav', defaultValue: 'Cài đặt tài khoản' })}</span>,
      onClick: () => navigate('/profile?tab=settings'),
    },
    {
      key: 'security',
      icon: <SafetyCertificateOutlined style={{ color: '#16A34A', fontSize: 14 }} />,
      label: <span style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>{t('userMenu.security', { ns: 'nav', defaultValue: 'Bảo mật tài khoản' })}</span>,
      onClick: () => navigate('/profile?tab=security'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined style={{ color: '#DC2626', fontSize: 14 }} />,
      danger: true,
      label: <span style={{ fontWeight: 500, fontSize: 13 }}>{t('userMenu.logout', { ns: 'nav' })}</span>,
      onClick: handleLogout,
    },
  ]

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/svg?search=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <>
      <header
        style={{
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          height: 56,
          padding: '0 20px',
          background: '#FFFFFF',
          borderBottom: '1px solid #E5E7EB',
          zIndex: 10,
        }}
      >
        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="pcut-mobile-menu-btn"
          aria-label="Open navigation menu"
          style={{
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            border: '1px solid #E5E7EB',
            borderRadius: 6,
            background: '#FFFFFF',
            color: '#111827',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <MenuOutlined style={{ fontSize: 16 }} />
        </button>

        {/* Brand Logo & Title */}
        <div
          onClick={() => navigate('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
        >
          <img
            src={pcutLogo}
            alt="PCUT"
            style={{
              height: 24,
              width: 'auto',
              display: 'block',
              objectFit: 'contain',
            }}
          />
        </div>

        <span
          className="pcut-header-badge"
          style={{
            padding: '3px 8px',
            background: '#EFF6FF',
            border: '1px solid #DBEAFE',
            borderRadius: 6,
            font: "500 11px 'IBM Plex Sans', sans-serif",
            letterSpacing: '0.04em',
            color: '#2563EB',
            whiteSpace: 'nowrap',
          }}
        >
          {t('systemAdmin', { ns: 'nav' })}
        </span>

        {/* Search, Language Switcher & User Profile */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            className="pcut-header-search"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 12px',
              background: '#F8FAFC',
              border: searchFocused ? '1px solid #2563EB' : '1px solid #E5E7EB',
              borderRadius: 6,
              transition: 'all 0.15s ease',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5 21 21" />
            </svg>
            <input
              placeholder={t('searchPlaceholder', { ns: 'nav' })}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onKeyDown={handleSearchKeyDown}
              style={{
                width: 180,
                border: 0,
                outline: 'none',
                background: 'transparent',
                font: "400 12.5px 'IBM Plex Sans', sans-serif",
                color: '#111827',
              }}
            />
          </div>

          <LanguageSwitcher theme="light" compact />

          <Dropdown
            menu={{ items: userMenuItems }}
            trigger={['click']}
            placement="bottomRight"
            overlayStyle={{
              borderRadius: 12,
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
              border: '1px solid #E5E7EB',
              background: '#FFFFFF',
              padding: 4,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '3px 10px 3px 3px',
                background: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: 20,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#CBD5E1'
                e.currentTarget.style.background = '#F8FAFC'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#E5E7EB'
                e.currentTarget.style.background = '#FFFFFF'
              }}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.username}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: '#2563EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    font: "600 11px 'IBM Plex Sans', sans-serif",
                    color: '#FFFFFF',
                  }}
                >
                  {userInitials}
                </span>
              )}
              <span style={{ font: "500 12.5px 'IBM Plex Sans', sans-serif", color: '#111827', whiteSpace: 'nowrap' }}>
                {user?.fullName || user?.username || userRoleDisplay}
              </span>
              <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ marginLeft: 2 }}>
                <path d="M1 1L5 5L9 1" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </Dropdown>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        placement="left"
        width={260}
        styles={{
          body: { padding: 0, background: '#FFFFFF' },
          header: { background: '#FFFFFF', borderBottom: '1px solid #E5E7EB', color: '#111827' },
        }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={pcutLogo} alt="PCUT" style={{ height: 20, width: 'auto' }} />
          </div>
        }
      >
        <AppSidebar
          className=""
          onNavigate={() => setMobileMenuOpen(false)}
          style={{ width: '100%', minHeight: 'auto', borderRight: 0 }}
        />
      </Drawer>


    </>
  )
}
