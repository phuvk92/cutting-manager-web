import React from 'react'
import { ExclamationCircleOutlined } from '@ant-design/icons'

interface DealerNotLinkedNoticeProps {
  message?: string | null
}

export const DealerNotLinkedNotice: React.FC<DealerNotLinkedNoticeProps> = ({ message }) => {
  return (
    <div
      style={{
        padding: '18px 20px',
        background: '#FBF0DF',
        border: '1px solid #EAD1A6',
        borderRadius: 6,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        color: '#6E470D',
      }}
    >
      <ExclamationCircleOutlined style={{ fontSize: 18, color: '#B4741E', marginTop: 2 }} />
      <div>
        <div style={{ font: "600 13px 'IBM Plex Sans', sans-serif" }}>
          Tài khoản chưa được liên kết với đại lý
        </div>
        <div style={{ marginTop: 4, font: "400 12px/1.6 'IBM Plex Sans', sans-serif" }}>
          {message ||
            'Tài khoản đại lý này chưa được liên kết với đại lý nào. Vui lòng liên hệ Quản trị viên để gán đại lý trước khi sử dụng Dealer Portal.'}
        </div>
      </div>
    </div>
  )
}
