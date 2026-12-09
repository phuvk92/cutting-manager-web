import React, { useEffect, useState } from 'react'
import { Card, Descriptions, Space, Tag, Typography } from 'antd'
import { ShopOutlined } from '@ant-design/icons'
import { PageHeader } from '@/components/common/PageHeader'
import { DealerLogoManager } from '@/features/dealers/DealerLogoManager'
import { useAuthStore } from '@/stores/authStore'
import { dealerService } from '@/services/dealers/dealerService'
import { Dealer } from '@/types/dealer'

const { Text } = Typography

export const DealerSettingsPage: React.FC = () => {
  const { user } = useAuthStore()
  const [dealer, setDealer] = useState<Dealer | null>(null)

  useEffect(() => {
    if (user?.dealerId) {
      dealerService
        .getDealerById(user.dealerId)
        .then(setDealer)
        .catch(() => {})
    }
  }, [user?.dealerId])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <PageHeader
        title="Cài đặt đại lý & Quản lý Logo"
        subtitle="Tùy chỉnh logo thương hiệu hiển thị đồng bộ trên App cắt cho các tài khoản thuộc đại lý"
      />

      {dealer && (
        <Card
          size="small"
          style={{ borderRadius: 8, borderColor: '#E5E7EB', background: '#FFFFFF' }}
          title={
            <Space>
              <ShopOutlined style={{ color: '#2563EB' }} />
              <span>Thông tin đại lý</span>
            </Space>
          }
        >
          <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }} bordered>
            <Descriptions.Item label="Mã đại lý">
              <Tag color="purple" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                {dealer.code}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Tên đại lý">
              <Text strong>{dealer.name}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="Khu vực">{dealer.region || '—'}</Descriptions.Item>
            <Descriptions.Item label="Người liên hệ">{dealer.contactPerson || '—'}</Descriptions.Item>
            <Descriptions.Item label="Điện thoại">{dealer.phone || '—'}</Descriptions.Item>
            <Descriptions.Item label="Email">{dealer.email || '—'}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      <DealerLogoManager
        mode="me"
        dealerId={user?.dealerId ?? undefined}
        dealerName={dealer?.name || user?.dealerName || undefined}
        dealerCode={dealer?.code || user?.dealerCode || undefined}
      />
    </div>
  )
}
