import React, { useEffect } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, App as AntApp, theme } from 'antd'
import { useAuthStore } from '@/stores/authStore'
import { useLocaleStore } from '@/stores/localeStore'
import { AppRoutes } from '@/routes/AppRoutes'

export const App: React.FC = () => {
  const { initAuth } = useAuthStore()
  const { antdLocale } = useLocaleStore()

  useEffect(() => {
    initAuth()
  }, [initAuth])

  return (
    <ConfigProvider
      locale={antdLocale}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#2563EB',
          colorPrimaryHover: '#1D4ED8',
          borderRadius: 8,
          fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          colorBgBase: '#FFFFFF',
          colorBgContainer: '#FFFFFF',
          colorBgElevated: '#FFFFFF',
          colorBgLayout: '#F8FAFC',
          colorTextBase: '#111827',
          colorText: '#111827',
          colorTextSecondary: '#475569',
          colorTextTertiary: '#64748B',
          colorBorder: '#E5E7EB',
          colorBorderSecondary: '#F1F5F9',
          colorLink: '#2563EB',
          colorLinkHover: '#1D4ED8',
          colorSuccess: '#16A34A',
          colorWarning: '#D97706',
          colorError: '#DC2626',
        },
        components: {
          Button: {
            colorPrimary: '#2563EB',
            colorPrimaryHover: '#1D4ED8',
            borderRadius: 8,
            controlHeight: 36,
          },
          Menu: {
            itemBg: '#FFFFFF',
            itemColor: '#475569',
            itemSelectedColor: '#2563EB',
            itemSelectedBg: '#EFF6FF',
            itemHoverBg: '#F1F5F9',
            itemHoverColor: '#111827',
            itemBorderRadius: 8,
            activeBarBorderWidth: 0,
          },
          Table: {
            headerBg: '#F8FAFC',
            headerColor: '#475569',
            rowHoverBg: '#F8FAFC',
            borderColor: '#E5E7EB',
            colorBgContainer: '#FFFFFF',
          },
          Card: {
            colorBgContainer: '#FFFFFF',
            colorBorderSecondary: '#E5E7EB',
            borderRadiusLG: 12,
          },
          Modal: {
            contentBg: '#FFFFFF',
            headerBg: '#FFFFFF',
          },
          Input: {
            colorBgContainer: '#FFFFFF',
            colorBorder: '#E5E7EB',
            activeBorderColor: '#2563EB',
            hoverBorderColor: '#CBD5E1',
            borderRadius: 6,
          },
          Select: {
            colorBgContainer: '#FFFFFF',
            colorBorder: '#E5E7EB',
            colorBgElevated: '#FFFFFF',
            borderRadius: 6,
          },
          Dropdown: {
            colorBgElevated: '#FFFFFF',
          },
          Tooltip: {
            colorBgSpotlight: '#1E293B',
            colorTextLightSolid: '#FFFFFF',
          },
          Tabs: {
            colorPrimary: '#2563EB',
            itemColor: '#475569',
            itemSelectedColor: '#2563EB',
            itemHoverColor: '#111827',
            inkBarColor: '#2563EB',
          },
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  )
}

export default App
