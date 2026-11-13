import React, { useState } from 'react'
import { Modal, Button, Space, Tooltip } from 'antd'
import {
  DownloadOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  RedoOutlined,
  FileImageOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { SafeSvgViewer } from '@/components/svg/SafeSvgViewer'
import { svgService, normalizeSvgFilename } from '@/services/svg/svgService'

interface SvgPreviewModalProps {
  fileId: number | null
  title?: string
  open: boolean
  onClose: () => void
}

export const SvgPreviewModal: React.FC<SvgPreviewModalProps> = ({
  fileId,
  title,
  open,
  onClose,
}) => {
  const { t } = useTranslation(['parts', 'common'])
  const [scale, setScale] = useState(1)

  if (fileId === null) return null

  const handleZoomIn = () => setScale(s => Math.min(s + 0.25, 3))
  const handleZoomOut = () => setScale(s => Math.max(s - 0.25, 0.5))
  const handleResetZoom = () => setScale(1)

  const modalTitle = title || `File #${fileId}`

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 auto' }}>
            <FileImageOutlined style={{ color: '#7C3AED', fontSize: 16, flexShrink: 0 }} />
            <span
              style={{
                fontWeight: 600,
                fontSize: 14,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 420,
              }}
              title={modalTitle}
            >
              {modalTitle}
            </span>
          </div>
          <Space size={6} style={{ flexShrink: 0 }}>
            <Tooltip title={t('preview.zoomOut', { defaultValue: 'Thu nhỏ' })}>
              <Button size="small" icon={<ZoomOutOutlined />} onClick={handleZoomOut} disabled={scale <= 0.5} />
            </Tooltip>
            <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", minWidth: 42, textAlign: 'center' }}>
              {Math.round(scale * 100)}%
            </span>
            <Tooltip title={t('preview.zoomIn', { defaultValue: 'Phóng to' })}>
              <Button size="small" icon={<ZoomInOutlined />} onClick={handleZoomIn} disabled={scale >= 3} />
            </Tooltip>
            <Tooltip title={t('preview.resetZoom', { defaultValue: 'Đặt lại' })}>
              <Button size="small" icon={<RedoOutlined />} onClick={handleResetZoom} />
            </Tooltip>
          </Space>
        </div>
      }
      open={open}
      onCancel={() => {
        setScale(1)
        onClose()
      }}
      width={typeof window !== 'undefined' && window.innerWidth < 880 ? '96vw' : 840}
      footer={
        <Space wrap style={{ justifyContent: 'flex-end', width: '100%' }}>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            style={{ background: '#7C3AED', borderColor: '#7C3AED' }}
            onClick={() => svgService.downloadSvg(fileId, normalizeSvgFilename(title, fileId))}
          >
            {t('preview.download', { defaultValue: 'Tải xuống' })}
          </Button>
          <Button onClick={() => {
            setScale(1)
            onClose()
          }}>
            {t('actions.close', { ns: 'common', defaultValue: 'Đóng' })}
          </Button>
        </Space>
      }
      destroyOnHidden
    >
      <div style={{ padding: '12px 0' }}>
        <SafeSvgViewer svgId={fileId} height={460} scale={scale} title={title} />
      </div>
    </Modal>
  )
}
