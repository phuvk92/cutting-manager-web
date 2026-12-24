import React from 'react'

interface DealerSubHeaderProps {
  title: string
  subtitle?: string
  extra?: React.ReactNode
}

export const DealerSubHeader: React.FC<DealerSubHeaderProps> = ({ title, subtitle, extra }) => {
  return (
    <div
      style={{
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        minHeight: 43,
        padding: '9px 24px',
        background: '#FBFBFA',
        borderBottom: '1px solid #D8D7D2',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexWrap: 'wrap' }}>
        <span
          style={{
            width: 3,
            height: 16,
            background: '#7C3AED',
            borderRadius: 2,
            flex: 'none',
          }}
        />
        <span
          style={{
            font: "600 14px 'IBM Plex Sans', sans-serif",
            color: '#1B1B19',
          }}
        >
          {title}
        </span>
        {subtitle && (
          <span
            style={{
              font: "400 11.5px 'IBM Plex Sans', sans-serif",
              color: '#8A8983',
            }}
          >
            {subtitle}
          </span>
        )}
      </div>
      {extra && (
        <div className="pcut-dp-no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {extra}
        </div>
      )}
    </div>
  )
}
