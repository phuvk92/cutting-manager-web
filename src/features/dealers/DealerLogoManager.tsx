import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Popconfirm,
  Row,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd'
import type { UploadProps } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  HistoryOutlined,
  InboxOutlined,
  PictureOutlined,
  ReloadOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import { DealerLogoEvent, DealerLogoMetadata } from '@/types/dealer'
import { dealerLogoService } from '@/services/dealers/dealerLogoService'
import { extractApiError, extractErrorMessage } from '@/utils/error'
import { formatBytes } from '@/utils/formatters'
import { formatVietnamDateTime } from '@/utils/activityTime'

const { Dragger } = Upload
const { Text } = Typography

const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'svg'])
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/x-png',
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/webp',
  'image/svg+xml',
])
const DEFAULT_MAX_SIZE_BYTES = 2 * 1024 * 1024

interface DealerLogoManagerProps {
  mode: 'me' | 'admin'
  dealerId?: number
  dealerName?: string
  dealerCode?: string
  onLogoChanged?: (metadata: DealerLogoMetadata) => void
}

interface PendingPreview {
  file: File
  previewUrl: string
  width: number | null
  height: number | null
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : ''
}

function renderActionTag(action: string) {
  switch (action) {
    case 'DEALER_LOGO_CREATED':
      return <Tag color="green">Tải lên mới</Tag>
    case 'DEALER_LOGO_UPDATED':
      return <Tag color="blue">Cập nhật logo</Tag>
    case 'DEALER_LOGO_DELETED':
      return <Tag color="red">Xóa logo</Tag>
    default:
      return <Tag>{action}</Tag>
  }
}

export const DealerLogoManager: React.FC<DealerLogoManagerProps> = ({
  mode,
  dealerId,
  dealerName,
  dealerCode,
  onLogoChanged,
}) => {
  const [metadata, setMetadata] = useState<DealerLogoMetadata | null>(null)
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string | null>(null)
  const [history, setHistory] = useState<DealerLogoEvent[]>([])
  const [historyTotal, setHistoryTotal] = useState(0)
  const [historyPage, setHistoryPage] = useState(0)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingPreview | null>(null)

  const currentLogoUrlRef = useRef<string | null>(null)
  const pendingUrlRef = useRef<string | null>(null)

  const revokeCurrentLogoUrl = useCallback(() => {
    if (currentLogoUrlRef.current) {
      URL.revokeObjectURL(currentLogoUrlRef.current)
      currentLogoUrlRef.current = null
    }
    setCurrentLogoUrl(null)
  }, [])

  const clearPending = useCallback(() => {
    if (pendingUrlRef.current) {
      URL.revokeObjectURL(pendingUrlRef.current)
      pendingUrlRef.current = null
    }
    setPending(null)
  }, [])

  useEffect(() => {
    return () => {
      if (currentLogoUrlRef.current) URL.revokeObjectURL(currentLogoUrlRef.current)
      if (pendingUrlRef.current) URL.revokeObjectURL(pendingUrlRef.current)
    }
  }, [])

  const loadData = useCallback(
    async (histPage = 0) => {
      if (mode === 'admin' && !dealerId) return
      setLoading(true)
      setError(null)
      setNotLinked(false)
      try {
        const [meta, hist] = await Promise.all([
          mode === 'me'
            ? dealerLogoService.getMyLogo()
            : dealerLogoService.getDealerLogo(dealerId!),
          mode === 'me'
            ? dealerLogoService.getMyLogoHistory(histPage, 8)
            : dealerLogoService.getDealerLogoHistory(dealerId!, histPage, 8),
        ])

        setMetadata(meta)
        setHistory(hist.content || [])
        setHistoryTotal(hist.totalElements || 0)
        setHistoryPage(hist.page || 0)

        revokeCurrentLogoUrl()
        if (meta.hasLogo) {
          const blob =
            mode === 'me'
              ? await dealerLogoService.fetchMyLogoBlob({ version: meta.logoVersion })
              : await dealerLogoService.fetchDealerLogoBlob(dealerId!, {
                  version: meta.logoVersion,
                })
          const nextUrl = URL.createObjectURL(blob)
          currentLogoUrlRef.current = nextUrl
          setCurrentLogoUrl(nextUrl)
        }
      } catch (err) {
        const parsed = extractApiError(err)
        if (parsed.code === 'DEALER_NOT_LINKED') {
          setNotLinked(true)
          setError(parsed.message)
        } else {
          setError(parsed.message)
        }
      } finally {
        setLoading(false)
      }
    },
    [mode, dealerId, revokeCurrentLogoUrl]
  )

  useEffect(() => {
    clearPending()
    setSuccessMsg(null)
    loadData(0)
  }, [loadData, clearPending])

  const maxSizeBytes = metadata?.maxFileSizeBytes || DEFAULT_MAX_SIZE_BYTES

  const handleFileSelect = (file: File) => {
    setError(null)
    setSuccessMsg(null)
    const ext = getFileExtension(file.name)
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      setError('Định dạng file không được hỗ trợ. Vui lòng chọn ảnh PNG, JPG/JPEG, WEBP hoặc SVG.')
      return Upload.LIST_IGNORE
    }
    if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      setError(`Loại MIME không hợp lệ (${file.type}). Chỉ hỗ trợ PNG, JPG/JPEG, WEBP hoặc SVG.`)
      return Upload.LIST_IGNORE
    }
    if (file.size <= 0) {
      setError('File logo rỗng, vui lòng chọn file khác.')
      return Upload.LIST_IGNORE
    }
    if (file.size > maxSizeBytes) {
      setError(`Kích thước file (${formatBytes(file.size)}) vượt quá giới hạn tối đa ${formatBytes(maxSizeBytes)}.`)
      return Upload.LIST_IGNORE
    }

    if (pendingUrlRef.current) {
      URL.revokeObjectURL(pendingUrlRef.current)
      pendingUrlRef.current = null
    }
    const previewUrl = URL.createObjectURL(file)
    pendingUrlRef.current = previewUrl

    const initialPreview: PendingPreview = {
      file,
      previewUrl,
      width: null,
      height: null,
    }
    setPending(initialPreview)

    // Probe natural image dimensions safely via Image() without executing any script
    const img = new Image()
    img.onload = () => {
      if (pendingUrlRef.current === previewUrl) {
        setPending(prev =>
          prev && prev.previewUrl === previewUrl
            ? { ...prev, width: img.naturalWidth || null, height: img.naturalHeight || null }
            : prev
        )
      }
    }
    img.onerror = () => {
      // Let backend perform authoritative validation if client cannot decode (e.g. corrupt header)
    }
    img.src = previewUrl

    return false
  }

  const handleSaveLogo = async () => {
    if (!pending) return
    setSaving(true)
    setError(null)
    setSuccessMsg(null)
    try {
      const updated =
        mode === 'me'
          ? metadata?.hasLogo
            ? await dealerLogoService.updateMyLogo(pending.file)
            : await dealerLogoService.uploadMyLogo(pending.file)
          : metadata?.hasLogo
            ? await dealerLogoService.updateDealerLogo(dealerId!, pending.file)
            : await dealerLogoService.uploadDealerLogo(dealerId!, pending.file)

      clearPending()
      setSuccessMsg(
        metadata?.hasLogo
          ? `Đã cập nhật Logo mới (v${updated.logoVersion}). App cắt sẽ tự động đồng bộ logo này.`
          : `Đã tải lên Logo thương hiệu (v${updated.logoVersion}).`
      )
      message.success('Lưu Logo thành công!')
      onLogoChanged?.(updated)
      await loadData(0)
    } catch (err) {
      const msg = extractErrorMessage(err)
      setError(msg)
      message.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLogo = async () => {
    setDeleting(true)
    setError(null)
    setSuccessMsg(null)
    try {
      const updated =
        mode === 'me'
          ? await dealerLogoService.deleteMyLogo()
          : await dealerLogoService.deleteDealerLogo(dealerId!)
      clearPending()
      revokeCurrentLogoUrl()
      setSuccessMsg('Đã xóa Logo đại lý. Hệ thống và App cắt sẽ hiển thị Logo mặc định PCUT.')
      message.success('Đã xóa Logo đại lý')
      onLogoChanged?.(updated)
      await loadData(0)
    } catch (err) {
      const msg = extractErrorMessage(err)
      setError(msg)
      message.error(msg)
    } finally {
      setDeleting(false)
    }
  }

  const handleDownloadLogo = async () => {
    if (!metadata?.hasLogo) return
    setDownloading(true)
    try {
      const blob =
        mode === 'me'
          ? await dealerLogoService.fetchMyLogoBlob({
              download: true,
              version: metadata.logoVersion,
            })
          : await dealerLogoService.fetchDealerLogoBlob(dealerId!, {
              download: true,
              version: metadata.logoVersion,
            })
      const filename = metadata.originalFilename || `dealer-logo-${metadata.dealerCode || metadata.dealerId}.png`
      dealerLogoService.triggerBlobDownload(blob, filename)
    } catch (err) {
      message.error(extractErrorMessage(err))
    } finally {
      setDownloading(false)
    }
  }

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    maxCount: 1,
    showUploadList: false,
    accept: '.png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml',
    beforeUpload: handleFileSelect,
  }

  const historyColumns: ColumnsType<DealerLogoEvent> = [
    {
      title: 'Thời gian (UTC+7)',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 155,
      render: (val: string) => (
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: '#334155' }}>
          {formatVietnamDateTime(val)}
        </span>
      ),
    },
    {
      title: 'Thao tác',
      dataIndex: 'action',
      key: 'action',
      width: 130,
      render: (action: string) => renderActionTag(action),
    },
    {
      title: 'Phiên bản',
      dataIndex: 'logoVersion',
      key: 'logoVersion',
      width: 85,
      align: 'center',
      render: (v: number) => <Tag style={{ fontFamily: "'IBM Plex Mono', monospace" }}>v{v}</Tag>,
    },
    {
      title: 'File',
      key: 'file',
      render: (_: unknown, r: DealerLogoEvent) => (
        <div style={{ fontSize: 12 }}>
          <div style={{ color: '#0F172A', fontWeight: 500 }}>{r.originalFilename || '—'}</div>
          {r.fileSize ? (
            <div style={{ color: '#64748B', fontSize: 11 }}>{formatBytes(r.fileSize)}</div>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Người thực hiện',
      key: 'actor',
      width: 150,
      render: (_: unknown, r: DealerLogoEvent) => (
        <div>
          <Text strong style={{ fontSize: 12 }}>{r.actorUsername || '—'}</Text>
          {r.actorRole ? (
            <Tag color={r.actorRole === 'ADMIN' ? 'purple' : 'blue'} style={{ marginLeft: 6, fontSize: 10 }}>
              {r.actorRole}
            </Tag>
          ) : null}
        </div>
      ),
    },
  ]

  const effectiveName = metadata?.dealerName || dealerName || 'Đại lý'
  const effectiveCode = metadata?.dealerCode || dealerCode || '—'

  if (notLinked) {
    return (
      <Alert
        type="warning"
        showIcon
        message="Tài khoản chưa được liên kết với đại lý"
        description={
          error ||
          'Tài khoản đại lý này chưa được Quản trị viên gán vào đại lý nào trong hệ thống. Vui lòng liên hệ Quản trị viên để liên kết đại lý trước khi quản lý Logo.'
        }
        action={
          <Button size="small" icon={<ReloadOutlined spin={loading} />} onClick={() => loadData(0)}>
            Thử lại
          </Button>
        }
      />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={() => setError(null)}
          message="Không thể xử lý Logo"
          description={error}
        />
      )}

      {successMsg && (
        <Alert
          type="success"
          showIcon
          closable
          onClose={() => setSuccessMsg(null)}
          message={successMsg}
        />
      )}

      {/* Dealer & Current Logo Card */}
      <Card
        size="small"
        style={{ borderRadius: 8, borderColor: '#E5E7EB', background: '#FFFFFF' }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <Space>
              <PictureOutlined style={{ color: '#2563EB' }} />
              <span>Logo thương hiệu đại lý</span>
              <Tag color="purple" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{effectiveCode}</Tag>
              <Text type="secondary" style={{ fontSize: 12 }}>{effectiveName}</Text>
            </Space>
            <Button
              size="small"
              icon={<ReloadOutlined spin={loading} />}
              onClick={() => loadData(historyPage)}
            >
              Làm mới
            </Button>
          </div>
        }
      >
        <Spin spinning={loading}>
          <Row gutter={[20, 16]} align="top">
            {/* Current Active Logo */}
            <Col xs={24} md={10}>
              <div
                style={{
                  border: '1px solid #E5E7EB',
                  borderRadius: 8,
                  padding: 16,
                  background: '#F8FAFC',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong style={{ fontSize: 12.5, color: '#334155' }}>
                    Logo đang sử dụng
                  </Text>
                  {metadata?.hasLogo ? (
                    <Tag icon={<CheckCircleOutlined />} color="success">
                      Logo riêng · v{metadata.logoVersion}
                    </Tag>
                  ) : (
                    <Tag color="default">Mặc định PCUT</Tag>
                  )}
                </div>

                <div
                  style={{
                    width: '100%',
                    height: 160,
                    borderRadius: 8,
                    background: '#FFFFFF',
                    border: '1px dashed #CBD5E1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 16,
                    overflow: 'hidden',
                  }}
                >
                  {metadata?.hasLogo && currentLogoUrl ? (
                    <img
                      src={currentLogoUrl}
                      alt={`Logo ${effectiveName}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: '#64748B' }}>
                      <div
                        style={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontSize: 22,
                          fontWeight: 700,
                          color: '#2563EB',
                          letterSpacing: '0.08em',
                        }}
                      >
                        PCUT
                      </div>
                      <div style={{ fontSize: 12, marginTop: 4 }}>
                        Chưa tải lên logo riêng (đang dùng logo mặc định)
                      </div>
                    </div>
                  )}
                </div>

                {metadata?.hasLogo && (
                  <Space wrap style={{ width: '100%', justifyContent: 'center' }}>
                    <Button
                      icon={<DownloadOutlined />}
                      loading={downloading}
                      onClick={handleDownloadLogo}
                    >
                      Tải xuống
                    </Button>
                    <Popconfirm
                      title="Xóa logo đại lý?"
                      description="Sau khi xóa, App cắt của user thuộc đại lý này sẽ quay về dùng logo mặc định PCUT."
                      okText="Xác nhận xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true, loading: deleting }}
                      onConfirm={handleDeleteLogo}
                    >
                      <Button danger icon={<DeleteOutlined />} loading={deleting}>
                        Xóa Logo
                      </Button>
                    </Popconfirm>
                  </Space>
                )}
              </div>
            </Col>

            {/* Metadata + Upload / Preview */}
            <Col xs={24} md={14}>
              <Descriptions
                size="small"
                column={2}
                bordered
                style={{ marginBottom: 14, background: '#FFFFFF' }}
              >
                <Descriptions.Item label="Tên file" span={2}>
                  {metadata?.originalFilename || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Định dạng">
                  {metadata?.contentType || '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Kích thước file">
                  {metadata?.fileSize ? formatBytes(metadata.fileSize) : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Kích thước ảnh">
                  {metadata?.width && metadata?.height
                    ? `${metadata.width} × ${metadata.height} px`
                    : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Phiên bản">
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                    v{metadata?.logoVersion ?? 0}
                  </span>
                </Descriptions.Item>
                <Descriptions.Item label="Cập nhật lúc">
                  {metadata?.logoUpdatedAt ? formatVietnamDateTime(metadata.logoUpdatedAt) : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Người cập nhật">
                  {metadata?.logoUpdatedBy || '—'}
                </Descriptions.Item>
              </Descriptions>

              <Dragger
                {...uploadProps}
                style={{
                  background: '#FAFBFD',
                  borderColor: '#CBD5E1',
                  borderRadius: 8,
                  padding: '8px 12px',
                }}
              >
                <p className="ant-upload-drag-icon" style={{ marginBottom: 6 }}>
                  <InboxOutlined style={{ color: '#2563EB', fontSize: 30 }} />
                </p>
                <p className="ant-upload-text" style={{ fontSize: 13.5, fontWeight: 500, color: '#0F172A' }}>
                  {metadata?.hasLogo
                    ? 'Kéo thả hoặc bấm để chọn Logo mới thay thế'
                    : 'Kéo thả hoặc bấm để tải Logo đại lý lên'}
                </p>
                <p className="ant-upload-hint" style={{ fontSize: 12, color: '#64748B' }}>
                  Hỗ trợ PNG, JPG/JPEG, WEBP, SVG (tối đa {formatBytes(maxSizeBytes)}). Xem trước trước khi lưu.
                </p>
              </Dragger>

              {pending && (
                <Card
                  size="small"
                  style={{
                    marginTop: 14,
                    borderColor: '#93C5FD',
                    background: '#EFF6FF',
                    borderRadius: 8,
                  }}
                  title={
                    <Space size={6} style={{ color: '#1D4ED8', fontSize: 13 }}>
                      <EyeOutlined />
                      <span>Xem trước Logo mới trước khi lưu</span>
                    </Space>
                  }
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div
                      style={{
                        width: 112,
                        height: 84,
                        borderRadius: 6,
                        background: '#FFFFFF',
                        border: '1px solid #BFDBFE',
                        padding: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={pending.previewUrl}
                        alt="Xem trước logo mới"
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 180, fontSize: 12.5, color: '#1E293B' }}>
                      <div style={{ fontWeight: 600 }}>{pending.file.name}</div>
                      <div style={{ color: '#475569', marginTop: 2 }}>
                        Dung lượng: {formatBytes(pending.file.size)}
                        {pending.width && pending.height
                          ? ` · Kích thước: ${pending.width} × ${pending.height} px`
                          : ''}
                      </div>
                      <Space style={{ marginTop: 10 }}>
                        <Button
                          type="primary"
                          icon={metadata?.hasLogo ? <CloudUploadOutlined /> : <SaveOutlined />}
                          loading={saving}
                          onClick={handleSaveLogo}
                        >
                          {metadata?.hasLogo ? 'Lưu thay đổi Logo' : 'Lưu Logo mới'}
                        </Button>
                        <Button
                          icon={<CloseCircleOutlined />}
                          disabled={saving}
                          onClick={clearPending}
                        >
                          Hủy chọn
                        </Button>
                      </Space>
                    </div>
                  </div>
                </Card>
              )}
            </Col>
          </Row>
        </Spin>
      </Card>

      {/* Logo Change History Card */}
      <Card
        size="small"
        style={{ borderRadius: 8, borderColor: '#E5E7EB', background: '#FFFFFF' }}
        title={
          <Space>
            <HistoryOutlined style={{ color: '#2563EB' }} />
            <span>Lịch sử thay đổi Logo</span>
          </Space>
        }
      >
        <Table
          rowKey="id"
          size="small"
          loading={loading}
          dataSource={history}
          columns={historyColumns}
          locale={{ emptyText: <Empty description="Chưa có lịch sử cập nhật Logo" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          pagination={{
            current: historyPage + 1,
            pageSize: 8,
            total: historyTotal,
            size: 'small',
            onChange: p => loadData(p - 1),
          }}
        />
      </Card>
    </div>
  )
}
