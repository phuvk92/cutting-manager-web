import React, { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  extra?: ReactNode
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  extra,
}) => {
  return (
    <div
      style={{
        flex: 'none',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '6px 12px',
        padding: '12px 24px',
        background: '#FBFBFA',
        borderBottom: '1px solid #D8D7D2',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
        <span
          style={{
            width: 3,
            height: 16,
            background: '#7C3AED',
            borderRadius: 2,
            flex: 'none',
          }}
        />
        <span style={{ font: "600 15px 'IBM Plex Sans', sans-serif", color: '#1B1B19', whiteSpace: 'nowrap' }}>
          {title}
        </span>
        {subtitle && (
          <span style={{ font: "400 12px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
            {subtitle}
          </span>
        )}
      </div>
      {extra && <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>{extra}</div>}
    </div>
  )
}
