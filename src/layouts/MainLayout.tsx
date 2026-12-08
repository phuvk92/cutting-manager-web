import React from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { useSessionHeartbeat } from '@/hooks/useSessionHeartbeat'

export const MainLayout: React.FC = () => {
  useSessionHeartbeat()
  return (
    <div
      className="pcut-admin-layout"
      style={{
        height: '100vh',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#F8FAFC',
        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        color: '#111827',
        overflow: 'hidden',
      }}
    >
      {/* ══ THANH TRÊN (AppHeader) ══ */}
      <AppHeader />

      {/* ══ THÂN GIAO DIỆN (SIDEBAR + MAIN CONTENT) ══ */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <AppSidebar />

        {/* ══ NỘI DUNG CHÍNH (CONTENT) ══ */}
        <main
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            background: '#F8FAFC',
            overflowY: 'auto',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
