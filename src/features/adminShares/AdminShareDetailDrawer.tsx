import React, { useEffect, useState } from 'react'
import {
  Drawer,
  Descriptions,
  Tag,
  Typography,
  Space,
  Button,
  Divider,
  Timeline,
  Spin,
  Card,
  Row,
  Col,
  Statistic,
  Empty,
} from 'antd'
import {
  EyeOutlined,
  StopOutlined,
  CrownOutlined,
  UsergroupAddOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CheckOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { AdminShareItem, AdminShareActivity } from '@/types/adminShare'
import { adminShareService } from '@/services/adminShare/adminShareService'
import { SvgPreviewModal } from '@/features/svg/SvgPreviewModal'

const { Text } = Typography

interface AdminShareDetailDrawerProps {
  visible: boolean
  share: AdminShareItem | null
  onClose: () => void
  onRevoke: (share: AdminShareItem) => void
}

export const AdminShareDetailDrawer: React.FC<AdminShareDetailDrawerProps> = ({
  visible,
  share,
  onClose,
  onRevoke,
}) => {
  const { t } = useTranslation('shares')
  const [history, setHistory] = useState<AdminShareActivity[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    if (visible && share) {
      loadHistory(share.shareId)
    } else {
      setHistory([])
    }
  }, [visible, share])

  const loadHistory = async (shareId: string) => {
    try {
      setLoadingHistory(true)
      const data = await adminShareService.getHistory(shareId)
      setHistory(data)
    } catch (error) {
      console.error('Failed to load share history', error)
    } finally {
      setLoadingHistory(false)
    }
  }

  if (!share) return null

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'blue'
      case 'VERIFY':
        return 'cyan'
      case 'PREVIEW':
        return 'green'
      case 'DOWNLOAD':
        return 'purple'
      case 'REVOKE':
        return 'red'
      case 'EXPIRE':
        return 'orange'
      default:
        return 'gray'
    }
  }

  return (
    <>
      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 600, fontSize: 16 }}>{t('drawer.title')}</span>
            <Text
              code
              copyable
              style={{
                fontSize: 13,
                fontWeight: 600,
                fontFamily: "'IBM Plex Mono', monospace",
              }}
            >
              {share.shareId}
            </Text>
          </div>
        }
        placement="right"
        width={680}
        open={visible}
        onClose={onClose}
        extra={
          <Space>
            {share.fileId && (
              <Button
                type="default"
                icon={<EyeOutlined />}
                onClick={() => setPreviewOpen(true)}
              >
                {t('drawer.previewSvg')}
              </Button>
            )}
            {share.status === 'ACTIVE' && (
              <Button
                type="primary"
                danger
                icon={<StopOutlined />}
                onClick={() => onRevoke(share)}
              >
                {t('actions.revoke')}
              </Button>
            )}
          </Space>
        }
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          {/* Section 1: File Information */}
          <Card size="small" title={<span style={{ fontWeight: 600 }}>{t('drawer.fileInfo')}</span>}>
            <Descriptions column={{ xs: 1, sm: 2 }} size="small" bordered>
              <Descriptions.Item label={t('columns.fileName')} span={2}>
                <Text strong style={{ color: '#0F172A' }}>{share.fileName}</Text>
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.fileId')}>
                <Text code>#{share.fileId}</Text>
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.dealer')}>
                {share.sharedBy?.dealerName || share.recipient?.dealerName || '-'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* Section 2: Share Information */}
          <Card size="small" title={<span style={{ fontWeight: 600 }}>{t('drawer.shareInfo')}</span>}>
            <Descriptions column={{ xs: 1, sm: 2 }} size="small" bordered>
              <Descriptions.Item label={t('columns.shareId')}>
                <Text copyable code style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600 }}>
                  {share.shareId}
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.shareType')}>
                {share.shareType === 'ADMIN_TO_CLIENT' ? (
                  <Tag color="blue" icon={<CrownOutlined />} style={{ borderRadius: 4 }}>
                    {t('shareType.adminToClient')}
                  </Tag>
                ) : (
                  <Tag color="purple" icon={<UsergroupAddOutlined />} style={{ borderRadius: 4 }}>
                    {t('shareType.clientToClient')}
                  </Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.sharedBy')}>
                {share.sharedBy?.fullName || share.sharedBy?.username || share.ownerClientId || '-'}
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.recipient')}>
                {share.shareType === 'ADMIN_TO_CLIENT'
                  ? share.recipient?.fullName || share.recipient?.username || '-'
                  : share.recipient?.fullName || share.recipient?.username || t('receivers.multipleOrGuest')}
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.createdAt')}>
                {share.createdAt ? dayjs(share.createdAt).format('DD/MM/YYYY HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label={t('drawer.expiry', { defaultValue: 'Thời hạn' })}>
                {share.expiresAt ? dayjs(share.expiresAt).format('DD/MM/YYYY HH:mm:ss') : t('drawer.unlimited')}
              </Descriptions.Item>
              <Descriptions.Item label={t('columns.status')} span={2}>
                {share.status === 'ACTIVE' && (
                  <Tag color="success" icon={<CheckCircleOutlined />} style={{ borderRadius: 4 }}>
                    {t('status.active')}
                  </Tag>
                )}
                {share.status === 'REVOKED' && (
                  <Tag color="error" icon={<StopOutlined />} style={{ borderRadius: 4 }}>
                    {t('status.revoked')}
                  </Tag>
                )}
                {share.status === 'EXPIRED' && (
                  <Tag color="default" icon={<ClockCircleOutlined />} style={{ borderRadius: 4 }}>
                    {t('status.expired')}
                  </Tag>
                )}
              </Descriptions.Item>
              {share.status === 'REVOKED' && (
                <>
                  <Descriptions.Item label={t('drawer.revokedAt')}>
                    {share.revokedAt ? dayjs(share.revokedAt).format('DD/MM/YYYY HH:mm:ss') : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label={t('drawer.revokedBy')}>
                    {share.revokedBy?.fullName || share.revokedBy?.username || (share.revokedBy?.id ? `User #${share.revokedBy.id}` : '-')}
                  </Descriptions.Item>
                  <Descriptions.Item label={t('drawer.revokeReason')} span={2}>
                    <Text type="danger">{share.revokeReason || t('drawer.noReason', { defaultValue: 'Không có lý do' })}</Text>
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>
          </Card>

          {/* Section 3: Access Statistics */}
          <Card size="small" title={<span style={{ fontWeight: 600 }}>{t('drawer.accessStats')}</span>}>
            <Row gutter={16}>
              <Col span={8}>
                <Statistic
                  title={<span style={{ fontSize: 12, color: '#64748B' }}>{t('columns.views')}</span>}
                  value={share.previewCount}
                  valueStyle={{ color: '#1677ff', fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700 }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title={<span style={{ fontSize: 12, color: '#64748B' }}>{t('columns.downloads')}</span>}
                  value={share.downloadCount}
                  valueStyle={{ color: '#52c41a', fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700 }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title={<span style={{ fontSize: 12, color: '#64748B' }}>{t('drawer.verifies')}</span>}
                  value={share.verifyCount}
                  valueStyle={{ color: '#722ed1', fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700 }}
                />
              </Col>
            </Row>
            <Divider style={{ margin: '12px 0' }} />
            <Descriptions column={{ xs: 1, sm: 2 }} size="small">
              <Descriptions.Item label={t('columns.lastAccess')} span={2}>
                {share.lastAccessedAt ? (
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                    {dayjs(share.lastAccessedAt).format('DD/MM/YYYY HH:mm:ss')}
                  </span>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* Section 4: Activity History (Timeline) */}
          <Card size="small" title={<span style={{ fontWeight: 600 }}>{t('drawer.activityHistory')}</span>}>
            {loadingHistory ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <Spin />
              </div>
            ) : history.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('drawer.noHistory')} />
            ) : (
              <Timeline
                style={{ marginTop: 12 }}
                items={history.map((act) => ({
                  color: getActionColor(act.action),
                  children: (
                    <div style={{ fontSize: 13 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <Tag color={getActionColor(act.action)} style={{ borderRadius: 4, fontWeight: 500 }}>
                          {act.actionDisplay || t(`actions.${act.action.toLowerCase()}`, { defaultValue: act.action })}
                        </Tag>
                        {act.result === 'SUCCESS' ? (
                          <Tag color="success" icon={<CheckOutlined />} style={{ borderRadius: 4 }}>
                            {t('results.SUCCESS')}
                          </Tag>
                        ) : (
                          <Tag color="error" icon={<CloseCircleOutlined />} style={{ borderRadius: 4 }}>
                            {t('results.FAILED')}
                          </Tag>
                        )}
                        <Text type="secondary" style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
                          {act.timestamp ? dayjs(act.timestamp).format('DD/MM/YYYY HH:mm:ss') : '-'}
                        </Text>
                      </div>
                      <div>
                        <Text strong style={{ color: '#1E293B' }}>
                          {act.actorUsername || act.clientSource || act.clientRecipient || 'Anonymous'}
                        </Text>
                        {act.clientIp && (
                          <Text type="secondary" style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>
                            ({act.clientIp})
                          </Text>
                        )}
                      </div>
                      {act.reason && (
                        <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 2 }}>
                          {act.reason}
                        </div>
                      )}
                    </div>
                  ),
                }))}
              />
            )}
          </Card>
        </Space>
      </Drawer>

      {/* SVG Preview Modal */}
      {previewOpen && share.fileId && (
        <SvgPreviewModal
          fileId={share.fileId}
          title={share.fileName}
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>
  )
}
