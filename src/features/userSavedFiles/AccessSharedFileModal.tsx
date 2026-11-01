import React, { useState } from 'react'
import { Modal, Form, Input, Button, Spin, message } from 'antd'
import { KeyOutlined, LockOutlined, DownloadOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { clientShareService } from '@/services/clientShare/clientShareService'
import { VerifyClientShareResponse } from '@/types/clientShare'
import { extractErrorMessage } from '@/utils/error'

const MONO = "'IBM Plex Mono', monospace"

export interface AccessSharedFileModalProps {
  open: boolean
  onClose: () => void
}

export const AccessSharedFileModal: React.FC<AccessSharedFileModalProps> = ({ open, onClose }) => {
  const { t } = useTranslation(['savedFiles', 'common'])
  const [form] = Form.useForm()
  const [verifying, setVerifying] = useState(false)
  const [shareData, setShareData] = useState<VerifyClientShareResponse | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const handleVerify = async (values: { shareId: string; password: string }) => {
    setVerifying(true)
    setShareData(null)
    setPreviewUrl(null)
    try {
      const res = await clientShareService.verify(values.shareId.trim(), values.password.trim())
      setShareData(res)
      message.success(t('clientShare.verifySuccess'))

      // Automatically load preview
      setLoadingPreview(true)
      try {
        const url = await clientShareService.previewBlobUrl(res.shareId, res.shareToken)
        setPreviewUrl(url)
      } catch (err) {
        console.error("Failed to load preview blob", err)
      } finally {
        setLoadingPreview(false)
      }
    } catch (err) {
      message.error(extractErrorMessage(err, t('common:error.DEFAULT')))
    } finally {
      setVerifying(false)
    }
  }

  const handleDownload = async () => {
    if (!shareData) return
    setDownloading(true)
    try {
      await clientShareService.download(shareData.shareId, shareData.shareToken, shareData.fileName)
      message.success("Tải file SVG thành công!")
    } catch (err) {
      message.error(extractErrorMessage(err, "Không thể tải file SVG"))
    } finally {
      setDownloading(false)
    }
  }

  const handleClose = () => {
    form.resetFields()
    setShareData(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    onClose()
  }

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyOutlined style={{ color: '#4F46E5', fontSize: 18 }} />
          <span style={{ fontWeight: 600 }}>{t('clientShare.accessModalTitle')}</span>
        </div>
      }
      open={open}
      onCancel={handleClose}
      footer={null}
      width={640}
      destroyOnClose
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 12 }}>
        <Form form={form} layout="vertical" onFinish={handleVerify}>
          <Form.Item
            name="shareId"
            label="Share ID"
            rules={[{ required: true, message: 'Vui lòng nhập Share ID' }]}
          >
            <Input
              prefix={<KeyOutlined style={{ color: '#9CA3AF' }} />}
              placeholder={t('clientShare.shareIdPlaceholder')}
              style={{ fontFamily: MONO }}
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={t('clientShare.passwordLabel')}
            rules={[{ required: true, message: t('clientShare.passwordPlaceholder') }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#9CA3AF' }} />}
              placeholder={t('clientShare.passwordPlaceholder')}
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={verifying}
            style={{ width: '100%', background: '#4F46E5', borderColor: '#4F46E5' }}
          >
            {verifying ? t('clientShare.verifyingBtn') : t('clientShare.verifyBtn')}
          </Button>
        </Form>

        {shareData && (
          <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: 14, background: '#F8FAFC' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#1E293B' }}>{shareData.fileName}</div>
                <div style={{ fontSize: 11, color: '#64748B', fontFamily: MONO }}>Share ID: {shareData.shareId}</div>
              </div>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                loading={downloading}
                onClick={handleDownload}
                style={{ background: '#10B981', borderColor: '#10B981' }}
              >
                {t('clientShare.downloadSvgBtn')}
              </Button>
            </div>

            {loadingPreview ? (
              <div style={{ textAlign: 'center', padding: 32 }}>
                <Spin tip="Đang giải mã và kết xuất SVG on-the-fly..." />
              </div>
            ) : previewUrl ? (
              <div
                style={{
                  border: '1px solid #CBD5E1',
                  borderRadius: 6,
                  background: '#FFFFFF',
                  padding: 12,
                  textAlign: 'center',
                  maxHeight: 320,
                  overflow: 'auto',
                }}
              >
                <img
                  src={previewUrl}
                  alt={shareData.fileName}
                  style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain' }}
                />
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Modal>
  )
}
