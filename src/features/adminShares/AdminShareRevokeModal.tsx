import React, { useState } from 'react'
import { Modal, Input, Alert, Typography } from 'antd'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { AdminShareItem } from '@/types/adminShare'

const { Text } = Typography
const { TextArea } = Input

interface AdminShareRevokeModalProps {
  visible: boolean
  share: AdminShareItem | null
  onClose: () => void
  onConfirm: (reason?: string) => Promise<void>
}

export const AdminShareRevokeModal: React.FC<AdminShareRevokeModalProps> = ({
  visible,
  share,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation('shares')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)

  if (!share) return null

  const handleConfirm = async () => {
    try {
      setLoading(true)
      await onConfirm(reason.trim() ? reason.trim() : undefined)
      setReason('')
      onClose()
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setReason('')
    onClose()
  }

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ff4d4f' }}>
          <ExclamationCircleOutlined />
          <span>{t('actions.revokeTitle')}</span>
        </div>
      }
      open={visible}
      onOk={handleConfirm}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText={t('actions.revoke')}
      cancelText={t('common.cancel', { defaultValue: 'Hủy' })}
      okButtonProps={{ danger: true }}
      destroyOnClose
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ margin: 0 }}>
          {t('actions.revokeConfirm', { name: share.fileName })}
        </p>

        <div>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Share ID:{' '}
          </Text>
          <Text code copyable>
            {share.shareId}
          </Text>
        </div>

        <Alert
          message={t('actions.revokeWarning')}
          type="warning"
          showIcon
        />

        <div>
          <div style={{ marginBottom: 6 }}>
            <Text strong style={{ fontSize: 13 }}>
              {t('actions.revokeReason')}
            </Text>
          </div>
          <TextArea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('actions.revokeReasonPlaceholder')}
            rows={3}
            maxLength={500}
            showCount
          />
        </div>
      </div>
    </Modal>
  )
}
