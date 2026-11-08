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
        gap: '8px 16px',
        padding: '14px 24px',
        background: '#FFFFFF',
        borderBottom: '1px solid #E5E7EB',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
        <span
          style={{
            width: 3.5,
            height: 18,
            background: '#2563EB',
            borderRadius: 2,
            flex: 'none',
          }}
        />
        <span style={{ font: "600 16px 'IBM Plex Sans', sans-serif", color: '#111827', whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>
          {title}
        </span>
        {subtitle && (
          <span style={{ font: "400 13px 'IBM Plex Sans', sans-serif", color: '#475569' }}>
            {subtitle}
          </span>
        )}
      </div>
      {extra && <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>{extra}</div>}
    </div>
  )
}
