import React, { useEffect, useState } from 'react'
import { dealerLogoService } from '@/services/dealers/dealerLogoService'

interface DealerLogoThumbnailProps {
  dealerId: number
  dealerName?: string
  hasLogo?: boolean
  logoVersion?: number
  mode?: 'me' | 'admin'
  size?: number
}

export const DealerLogoThumbnail: React.FC<DealerLogoThumbnailProps> = ({
  dealerId,
  dealerName = 'Dealer',
  hasLogo = false,
  logoVersion = 0,
  mode = 'admin',
  size = 36,
}) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    if (!hasLogo) {
      setObjectUrl(null)
      setLoadFailed(false)
      return
    }

    let active = true
    let createdUrl: string | null = null
    const controller = new AbortController()
    setLoadFailed(false)

    const fetchPromise =
      mode === 'me'
        ? dealerLogoService.fetchMyLogoBlob({ version: logoVersion, signal: controller.signal })
        : dealerLogoService.fetchDealerLogoBlob(dealerId, {
            version: logoVersion,
            signal: controller.signal,
          })

    fetchPromise
      .then(blob => {
        if (!active) return
        createdUrl = URL.createObjectURL(blob)
        setObjectUrl(createdUrl)
      })
      .catch(() => {
        if (active) setLoadFailed(true)
      })

    return () => {
      active = false
      controller.abort()
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [dealerId, hasLogo, logoVersion, mode])

  if (!hasLogo || loadFailed || !objectUrl) {
    return (
      <div
        title={`${dealerName} (Mặc định PCUT)`}
        style={{
          width: size,
          height: size,
          borderRadius: 6,
          background: '#F8FAFC',
          border: '1px solid #E2E8F0',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: Math.max(9, Math.round(size * 0.25)),
          fontWeight: 700,
          color: '#64748B',
          letterSpacing: '0.02em',
        }}
      >
        PCUT
      </div>
    )
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        padding: 3,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <img
        src={objectUrl}
        alt={`Logo ${dealerName}`}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  )
}
