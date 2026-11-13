import React, { useEffect, useState } from 'react'
import { Spin, Alert } from 'antd'
import { svgService } from '@/services/svg/svgService'

interface SafeSvgViewerProps {
  svgId: number
  height?: number | string
  width?: number | string
  scale?: number
  title?: string
  layout?: string
  style?: React.CSSProperties
}

export const SafeSvgViewer: React.FC<SafeSvgViewerProps> = ({
  svgId,
  height = 360,
  width = '100%',
  scale = 1,
  title,
  layout = 'raw',
  style,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [objectFailed, setObjectFailed] = useState(false)

  useEffect(() => {
    let active = true
    let currentUrl: string | null = null

    setLoading(true)
    setError(null)
    setObjectFailed(false)

    svgService
      .getPreviewBlobUrl(svgId, layout)
      .then(url => {
        if (active) {
          currentUrl = url
          setBlobUrl(url)
          setLoading(false)
        } else {
          URL.revokeObjectURL(url)
        }
      })
      .catch(err => {
        if (active) {
          setError(err?.message || 'Failed to load preview')
          setLoading(false)
        }
      })

    return () => {
      active = false
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl)
      }
    }
  }, [svgId, layout])

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height,
          width,
          background: '#FAFAFA',
          borderRadius: 8,
          border: '1px dashed #D9D9D9',
        }}
      >
        <Spin tip="Rendering preview safely..." />
      </div>
    )
  }

  if (error || !blobUrl) {
    return (
      <div style={{ height, width, padding: 16 }}>
        <Alert
          type="warning"
          showIcon
          message="Preview Unavailable"
          description={error || 'Could not display graphic content safely.'}
        />
      </div>
    )
  }

  const isRaster = title ? /\.(jpe?g|png|webp|gif|bmp)$/i.test(title) : false

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height,
        width,
        background: '#FFFFFF',
        borderRadius: 8,
        border: '1px solid #E2E8F0',
        overflow: 'auto',
        padding: 16,
        backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.06) 1px, transparent 1px)',
        backgroundSize: '16px 16px',
        boxShadow: 'inset 0 0 10px rgba(0,0,0,0.03)',
        ...style,
      }}
    >
      {isRaster || objectFailed ? (
        <img
          src={blobUrl}
          alt={title || 'Graphic Preview'}
          style={{
            maxWidth: `${scale * 100}%`,
            maxHeight: `${scale * 100}%`,
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            transition: 'transform 0.15s ease',
            objectFit: 'contain',
            display: 'block',
            margin: 'auto',
          }}
          onError={() => setObjectFailed(true)}
        />
      ) : (
        <object
          data={blobUrl}
          type="image/svg+xml"
          onError={() => setObjectFailed(true)}
          style={{
            maxWidth: `${scale * 100}%`,
            maxHeight: `${scale * 100}%`,
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
            transition: 'transform 0.15s ease',
            objectFit: 'contain',
          }}
          aria-label={title || 'Safe Graphic'}
        >
          <img
            src={blobUrl}
            alt={title || 'Graphic Preview'}
            style={{
              maxWidth: `${scale * 100}%`,
              maxHeight: `${scale * 100}%`,
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              objectFit: 'contain',
            }}
          />
        </object>
      )}
    </div>
  )
}
