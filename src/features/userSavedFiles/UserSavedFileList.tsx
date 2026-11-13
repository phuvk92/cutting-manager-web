import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Table,
  Select,
  DatePicker,
  Button,
  Space,
  Tooltip,
  Empty,
  message,
  Typography,
  Tag,
  Spin,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import {
  SearchOutlined,
  KeyOutlined,
  ReloadOutlined,
  EyeOutlined,
  DownloadOutlined,
  FileImageOutlined,
  ShopOutlined,
  ShareAltOutlined,
  ClearOutlined,
  CheckCircleOutlined,
  HddOutlined,
  AppstoreOutlined,
  UserOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  UserSavedFile,
  UserSavedFileFilterParams,
  UserSavedFileListResponse,
} from '@/types/userSavedFile'
import { CatalogOption } from '@/types/category'
import { Dealer } from '@/types/dealer'
import { User } from '@/types/user'
import { VehicleNode } from '@/types/adminFile'
import { userSavedFileService } from '@/services/userSavedFile/userSavedFileService'
import { vehicleNodeService } from '@/services/admin/vehicleNodeService'
import { dealerService } from '@/services/dealers/dealerService'
import { userService } from '@/services/users/userService'
import { UserSavedFileDetailDrawer } from './UserSavedFileDetailDrawer'
import { UserSavedFilePreviewModal } from './UserSavedFilePreviewModal'
import { UserSavedFileShareModal } from './UserSavedFileShareModal'
import { AccessSharedFileModal } from './AccessSharedFileModal'
import { useAuthStore } from '@/stores/authStore'
import { formatBytes, normalizeSvgFilename } from '@/utils/formatters'
import { extractErrorMessage } from '@/utils/error'
import './UserSavedFiles.css'

const { RangePicker } = DatePicker
const { Text } = Typography

const FONT = "'IBM Plex Sans', sans-serif"
const MONO = "'IBM Plex Mono', monospace"

/** Ảnh xem trước thu nhỏ của file SVG / JPG — tỷ lệ chuẩn 50×80 px */
const FileThumb: React.FC<{ fileId: number; title: string; canPreview?: boolean; onClick?: () => void }> = ({
  fileId,
  title,
  canPreview = true,
  onClick,
}) => {
  const [blob, setBlob] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    if (!canPreview) {
      setLoading(false)
      return
    }
    let active = true
    let currentUrl: string | null = null
    setBlob(null)
    setLoading(true)
    setFailed(false)
    setImgFailed(false)

    userSavedFileService
      .getPreviewBlobUrl(fileId)
      .then(u => {
        if (active) {
          currentUrl = u
          setBlob(u)
          setLoading(false)
        } else {
          URL.revokeObjectURL(u)
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true)
          setLoading(false)
        }
      })

    return () => {
      active = false
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl)
      }
    }
  }, [fileId, canPreview])

  return (
    <Tooltip title={canPreview ? `Nhấn để xem trước: ${title}` : title}>
      <span
        onClick={canPreview ? onClick : undefined}
        style={{
          width: 50,
          height: 80,
          border: '1px solid #E2E8F0',
          borderRadius: 4,
          background: '#FFFFFF',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: canPreview ? 'pointer' : 'default',
          flexShrink: 0,
          boxSizing: 'border-box',
          transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        }}
      >
        {loading ? (
          <Spin size="small" />
        ) : blob && !failed ? (
          !imgFailed ? (
            <img
              src={blob}
              alt={title}
              loading="lazy"
              decoding="async"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
                margin: 'auto',
              }}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <object
              data={blob}
              type="image/svg+xml"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                display: 'block',
                pointerEvents: 'none',
              }}
              aria-label={title || 'SVG'}
            />
          )
        ) : (
          <FileImageOutlined style={{ color: '#C9C8C3', fontSize: 20 }} />
        )}
      </span>
    </Tooltip>
  )
}

const getInitials = (name?: string, username?: string) => {
  const target = name || username || 'U'
  const parts = target.trim().split(' ')
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return target.slice(0, 2).toUpperCase()
}

export const UserSavedFileList: React.FC = () => {
  const { t } = useTranslation('savedFiles')
  // Data state
  const [data, setData] = useState<UserSavedFile[]>([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)

  // Filter options
  const [categories, setCategories] = useState<CatalogOption[]>([])
  const [brandTrees, setBrandTrees] = useState<VehicleNode[]>([])
  const [dealers, setDealers] = useState<Dealer[]>([])
  const [users, setUsers] = useState<User[]>([])

  // Filter values
  const [keyword, setKeyword] = useState<string>('')
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined)
  const [selectedBrand, setSelectedBrand] = useState<number | undefined>(undefined)
  const [selectedModel, setSelectedModel] = useState<number | undefined>(undefined)
  const [selectedDealer, setSelectedDealer] = useState<number | undefined>(undefined)
  const [selectedUser, setSelectedUser] = useState<number | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(undefined)
  const [selectedSource, setSelectedSource] = useState<string | undefined>(undefined)

  // Modals / Drawer
  const [selectedFileForDetail, setSelectedFileForDetail] = useState<UserSavedFile | null>(null)

  const authUser = useAuthStore(state => state.user)
  const isAdmin = authUser?.role === 'ADMIN'
  const isAgent = authUser?.role === 'AGENT'
  const isUser = authUser?.role === 'USER'

  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [accessShareOpen, setAccessShareOpen] = useState(false)
  const [fileToShare, setFileToShare] = useState<UserSavedFile | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [previewFileId, setPreviewFileId] = useState<number | null>(null)
  const [previewTitle, setPreviewTitle] = useState<string>('')
  const [previewOpen, setPreviewOpen] = useState(false)

  // Debounce search keyword
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(timer)
  }, [keyword])

  // Load dropdown options once
  useEffect(() => {
    vehicleNodeService
      .getFileCategories()
      .then(setCategories)
      .catch(() => {})

    vehicleNodeService
      .getBrandTrees()
      .then(setBrandTrees)
      .catch(() => {})

    if (isAdmin) {
      dealerService
        .getAllDealers()
        .then(setDealers)
        .catch(() => {})
    }

    userService
      .getUsers({ size: 100 })
      .then(res => setUsers(res.content || []))
      .catch(() => {})
  }, [])

  // Model options cascading from selected brand
  const modelOptions = useMemo(() => {
    if (!selectedBrand) return []
    const brand = brandTrees.find(b => b.id === selectedBrand)
    if (!brand || !brand.children) return []

    const list: { id: number; name: string }[] = []
    brand.children.forEach(series => {
      list.push({ id: series.id, name: series.name })
      if (series.children) {
        series.children.forEach(model => {
          list.push({ id: model.id, name: `${series.name} - ${model.name}` })
        })
      }
    })
    return list
  }, [selectedBrand, brandTrees])

  // Fetch list from backend
  const fetchList = useCallback(async () => {
    setLoading(true)
    try {
      const params: UserSavedFileFilterParams = {
        page,
        size: pageSize,
        keyword: debouncedKeyword || undefined,
        categoryId: selectedCategory,
        brandId: selectedBrand,
        modelId: selectedModel,
        dealerId: selectedDealer,
        userId: selectedUser,
        status: selectedStatus,
        createdFrom: dateRange?.[0] ? dateRange[0].startOf('day').toISOString() : undefined,
        createdTo: dateRange?.[1] ? dateRange[1].endOf('day').toISOString() : undefined,
      }

      const res: UserSavedFileListResponse = await userSavedFileService.list(params)
      let items = res.content || []
      if (selectedSource === 'ADMIN_LIBRARY') {
        items = items.filter(f => f.fileSource === 'ADMIN_LIBRARY' || f.id >= 1000000000)
      } else if (selectedSource === 'USER_SAVED') {
        items = items.filter(f => f.fileSource !== 'ADMIN_LIBRARY' && f.id < 1000000000)
      }
      setData(items)
      setTotal(selectedSource && selectedSource !== 'ALL' ? items.length : (res.totalElements || 0))
    } catch (err) {
      message.error(extractErrorMessage(err, t('messages.loadError')))
      setData([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [
    page,
    pageSize,
    debouncedKeyword,
    selectedCategory,
    selectedBrand,
    selectedModel,
    selectedDealer,
    selectedUser,
    selectedStatus,
    selectedSource,
    dateRange,
  ])

  useEffect(() => {
    fetchList()
  }, [fetchList])

  const hasFilter = useMemo(() => {
    return Boolean(
      keyword ||
        selectedSource !== undefined ||
        selectedCategory !== undefined ||
        selectedBrand !== undefined ||
        selectedModel !== undefined ||
        selectedDealer !== undefined ||
        selectedUser !== undefined ||
        selectedStatus !== undefined ||
        dateRange !== null
    )
  }, [
    keyword,
    selectedCategory,
    selectedBrand,
    selectedModel,
    selectedDealer,
    selectedUser,
    selectedStatus,
    selectedSource,
    dateRange,
  ])

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (keyword) count++
    if (selectedCategory !== undefined) count++
    if (selectedBrand !== undefined) count++
    if (selectedModel !== undefined) count++
    if (selectedDealer !== undefined) count++
    if (selectedUser !== undefined) count++
    if (selectedStatus !== undefined) count++
    if (dateRange !== null) count++
    return count
  }, [
    keyword,
    selectedCategory,
    selectedBrand,
    selectedModel,
    selectedDealer,
    selectedUser,
    selectedStatus,
    selectedSource,
    dateRange,
  ])

  const handleResetFilters = () => {
    setKeyword('')
    setDebouncedKeyword('')
    setSelectedSource(undefined)
    setSelectedCategory(undefined)
    setSelectedBrand(undefined)
    setSelectedModel(undefined)
    setSelectedDealer(undefined)
    setSelectedUser(undefined)
    setDateRange(null)
    setSelectedStatus(undefined)
    setPage(0)
  }

  const handleDownload = async (file: UserSavedFile) => {
    try {
      message.loading({ content: t('messages.downloading'), key: 'dl' })
      await userSavedFileService.download(file.id, normalizeSvgFilename(file.fileName, file.id))
      message.success({ content: t('messages.downloadSuccess'), key: 'dl' })
    } catch (err) {
      message.error({
        content: extractErrorMessage(err, t('messages.downloadError')),
        key: 'dl',
      })
    }
  }

  // Thống kê nhanh
  const stats = useMemo(() => {
    const activeCount = data.filter(d => d.status === 'ACTIVE').length
    const dealerSet = new Set(data.map(d => d.dealer?.name).filter(Boolean))
    const totalBytes = data.reduce((acc, cur) => acc + (cur.fileSize || 0), 0)
    return {
      total,
      activeCount,
      dealerCount: dealerSet.size,
      totalBytes,
    }
  }, [data, total])

  const columns: ColumnsType<UserSavedFile> = [
    {
      title: t('table.stt'),
      width: 50,
      align: 'center',
      render: (_, __, index) => (
        <span style={{ fontFamily: MONO, fontSize: 11.5, color: '#8A8983' }}>
          {page * pageSize + index + 1}
        </span>
      ),
    },
    {
      title: t('table.fileName'),
      dataIndex: 'fileName',
      key: 'fileName',
      width: 280,
      render: (text: string, record: UserSavedFile) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FileThumb
            fileId={record.id}
            title={text}
            canPreview={!isAgent}
            onClick={() => {
              if (!isAgent) {
                setPreviewFileId(record.id)
                setPreviewTitle(record.fileName)
                setPreviewOpen(true)
              }
            }}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              onClick={() => {
                setSelectedFileForDetail(record)
                setDetailOpen(true)
              }}
              style={{
                fontFamily: FONT,
                fontWeight: 600,
                fontSize: 12.5,
                color: '#6C3BD6',
                cursor: 'pointer',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 190,
              }}
              title={text}
            >
              {text}
            </div>
            <div style={{ fontSize: 11, color: '#8A8983', fontFamily: MONO, marginTop: 2 }}>
              {formatBytes(record.fileSize)} <span style={{ color: '#C9C8C3' }}>·</span> SVG
            </div>
          </div>
        </div>
      ),
    },
    {
      title: t('table.source'),
      key: 'fileSource',
      width: 175,
      render: (_, record: UserSavedFile) => {
        const isLibrary = record.fileSource === 'ADMIN_LIBRARY' || record.id >= 1000000000
        if (isLibrary) {
          return (
            <Tag color="purple" icon={<AppstoreOutlined />}>
              {t("table.sourceLibrary")}
            </Tag>
          )
        }
        if (record.accessType === 'SHARED') {
          return (
            <Tag color="cyan" icon={<ShareAltOutlined />}>
              {t("table.sourceShared")}
            </Tag>
          )
        }
        return (
          <Tag color="blue" icon={<UserOutlined />}>
            {t("table.sourcePersonal")}
          </Tag>
        )
      },
    },
    {
      title: t('table.category'),
      key: 'category',
      width: 125,
      render: (_, record) =>
        record.category?.name ? (
          <span
            style={{
              display: 'inline-block',
              padding: '2px 8px',
              background: '#F1EDFC',
              border: '1px solid #C9B6F5',
              borderRadius: 4,
              font: `500 11px ${FONT}`,
              color: '#5B2BB0',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={record.category.name}
          >
            {record.category.name}
          </span>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: t('table.vehicle'),
      key: 'vehicle',
      width: 175,
      render: (_, record) => {
        const vc = record.vehicleConfiguration
        if (!vc?.brandName && !vc?.modelName) {
          return <Text type="secondary">—</Text>
        }
        return (
          <div>
            <div style={{ fontWeight: 500, fontSize: 12.5, color: '#1B1B19', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={`${vc.brandName || ''} ${vc.modelName || ''}`}>
              {vc.brandName} {vc.modelName}
            </div>
            {(vc.yearFrom || vc.generationCode) && (
              <div style={{ fontSize: 11, color: '#8A8983', marginTop: 2 }}>
                {vc.yearFrom ? `${vc.yearFrom}${vc.yearTo ? `–${vc.yearTo}` : ''}` : ''}
                {vc.generationCode ? ` · ${vc.generationCode}` : ''}
              </div>
            )}
          </div>
        )
      },
    },
    {
      title: t('table.dimensions'),
      key: 'cutSize',
      width: 135,
      render: (_, record) => {
        const w = record.cutSize?.filmWidth ?? record.cutSize?.axisY
        const l = record.cutSize?.rollLength ?? record.cutSize?.axisX
        if (!w && !l) return <Text type="secondary">—</Text>
        return (
          <span style={{ fontFamily: MONO, fontSize: 11.5, color: '#35342F' }}>
            {w ? w.toLocaleString('vi-VN') : '—'} × {l ? l.toLocaleString('vi-VN') : '—'} mm
          </span>
        )
      },
    },
    {
      title: t('table.createdBy'),
      key: 'createdBy',
      width: 145,
      render: (_, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 26,
              height: 26,
              flexShrink: 0,
              borderRadius: '50%',
              background: '#EDEBE6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              font: `500 10.5px ${FONT}`,
              color: '#6E6D68',
            }}
          >
            {getInitials(record.createdBy?.displayName, record.createdBy?.username)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 500,
                fontSize: 12,
                color: '#1B1B19',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 105,
              }}
              title={record.createdBy?.displayName || record.createdBy?.username}
            >
              {record.createdBy?.displayName || record.createdBy?.username || '—'}
            </div>
            {record.createdBy?.username && (
              <div style={{ fontSize: 10.5, color: '#8A8983', fontFamily: MONO }}>
                @{record.createdBy.username}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: t('table.dealer'),
      key: 'dealer',
      width: 135,
      render: (_, record) =>
        record.dealer?.name ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShopOutlined style={{ color: '#6C3BD6', fontSize: 13, flexShrink: 0 }} />
            <span
              style={{
                font: `500 11.5px ${FONT}`,
                color: '#35342F',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={record.dealer.name}
            >
              {record.dealer.name}
            </span>
          </div>
        ) : (
          <Text type="secondary">—</Text>
        ),
    },
    {
      title: t('table.createdAt'),
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (dateStr: string) => {
        if (!dateStr) return '—'
        const d = new Date(dateStr)
        if (isNaN(d.getTime())) return '—'
        return (
          <span style={{ fontFamily: MONO, fontSize: 11, color: '#4A4945' }}>
            {d.toLocaleDateString('vi-VN')} {d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )
      },
    },
    {
      title: t('table.status'),
      dataIndex: 'status',
      key: 'status',
      width: 95,
      align: 'center',
      render: (status: string) => (
        <span
          style={{
            display: 'inline-block',
            padding: '2px 8px',
            borderRadius: 4,
            font: `500 11px ${FONT}`,
            background: status === 'ACTIVE' ? '#EBF8F0' : '#F1F0EC',
            border: `1px solid ${status === 'ACTIVE' ? '#B3E7C3' : '#D8D7D2'}`,
            color: status === 'ACTIVE' ? '#1E7E34' : '#6E6D68',
          }}
        >
          {status === 'ACTIVE' ? t('table.active') : t('table.deleted')}
        </span>
      ),
    },
    {
      title: t('table.actions'),
      key: 'action',
      width: 175,
      fixed: 'right',
      align: 'center',
      render: (_, record) => (
        <Space size={2} wrap>
          <Tooltip title={t("table.tooltipView")}>
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => {
                setSelectedFileForDetail(record)
                setDetailOpen(true)
              }}
              style={{ padding: '0 4px', color: '#4A4945' }}
            >{t("table.viewBtn")}</Button>
          </Tooltip>
          {isAdmin && (
            <Tooltip title={t("table.tooltipDownload")}>
              <Button
                type="link"
                size="small"
                icon={<DownloadOutlined />}
                onClick={() => handleDownload(record)}
                style={{ padding: '0 4px', color: '#1B1B19' }}
              >{t("table.downloadBtn")}</Button>
            </Tooltip>
          )}
          {isAdmin && (
            <Tooltip title={t("table.tooltipShare")}>
              <Button
                type="link"
                size="small"
                icon={<ShareAltOutlined />}
                onClick={() => {
                  setFileToShare(record)
                  setShareModalOpen(true)
                }}
                style={{ padding: '0 4px', color: '#7C3AED', fontWeight: 500 }}
              >{t("table.shareBtn")}</Button>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 4 Thẻ thống kê tổng quan (Responsive Grid) */}
      <div className="saved-files-stats-grid">
        <div className="saved-files-stat-card">
          <div className="saved-files-stat-info">
            <div className="saved-files-stat-label">{t("stats.total")}</div>
            <div className="saved-files-stat-value" style={{ color: '#1B1B19' }}>
              {stats.total.toLocaleString('vi-VN')}
            </div>
          </div>
          <div className="saved-files-stat-icon-wrap" style={{ background: '#F1EDFC', color: '#7C3AED' }}>
            <FileImageOutlined />
          </div>
        </div>

        <div className="saved-files-stat-card">
          <div className="saved-files-stat-info">
            <div className="saved-files-stat-label">{t("stats.active")}</div>
            <div className="saved-files-stat-value" style={{ color: '#1E7E34' }}>
              {stats.activeCount.toLocaleString('vi-VN')}
            </div>
          </div>
          <div className="saved-files-stat-icon-wrap" style={{ background: '#EBF8F0', color: '#1E7E34' }}>
            <CheckCircleOutlined />
          </div>
        </div>

        <div className="saved-files-stat-card">
          <div className="saved-files-stat-info">
            <div className="saved-files-stat-label">{t("stats.dealers")}</div>
            <div className="saved-files-stat-value" style={{ color: '#6C3BD6' }}>
              {stats.dealerCount.toLocaleString('vi-VN')}
            </div>
          </div>
          <div className="saved-files-stat-icon-wrap" style={{ background: '#F1EDFC', color: '#6C3BD6' }}>
            <ShopOutlined />
          </div>
        </div>

        <div className="saved-files-stat-card">
          <div className="saved-files-stat-info">
            <div className="saved-files-stat-label">{t("stats.storagePage")}</div>
            <div className="saved-files-stat-value" style={{ color: '#4A4945' }}>
              {formatBytes(stats.totalBytes)}
            </div>
          </div>
          <div className="saved-files-stat-icon-wrap" style={{ background: '#EDEBE6', color: '#4A4945' }}>
            <HddOutlined />
          </div>
        </div>
      </div>

      {/* Thanh bộ lọc & tìm kiếm chuẩn responsive */}
      <div className="saved-files-filter-box">
        {/* Hàng 1: Tìm kiếm & Hành động */}
        <div className="saved-files-toolbar-top">
          <div className="saved-files-search-wrap">
            <SearchOutlined style={{ color: '#8A8983', fontSize: 13, flexShrink: 0 }} />
            <input
              className="saved-files-search-input"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder={t("filters.searchPlaceholder")}
            />
            {keyword && (
              <span
                onClick={() => setKeyword('')}
                style={{ cursor: 'pointer', color: '#8A8983', fontSize: 12, padding: '0 4px' }}
                title="Xoá từ khoá"
              >
                ✕
              </span>
            )}
          </div>

          <div className="saved-files-toolbar-actions">
            <span style={{ font: `500 11.5px ${FONT}`, color: '#6E6D68', marginRight: 4 }}>
              {t("table.totalCount", { count: total.toLocaleString() })}
            </span>

            {hasFilter && (
              <button
                onClick={handleResetFilters}
                style={{
                  padding: '5px 10px',
                  border: '1px solid #C9B6F5',
                  borderRadius: 5,
                  background: '#F1EDFC',
                  cursor: 'pointer',
                  font: `500 11.5px ${FONT}`,
                  color: '#6C3BD6',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  transition: 'all 0.15s ease',
                }}
              >
                <ClearOutlined /> {t("table.clearFilterCount", { count: activeFilterCount })}
              </button>
            )}

            <Button
              icon={<KeyOutlined />}
              onClick={() => setAccessShareOpen(true)}
              style={{
                height: 32,
                borderColor: '#4F46E5',
                color: '#4F46E5',
                fontFamily: FONT,
                fontWeight: 500,
                fontSize: 12,
              }}
            >
              {t("clientShare.accessSharedFileBtn")}
            </Button>

            <Tooltip title={t("table.refreshTooltip")}>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => fetchList()}
                style={{
                  height: 32,
                  borderRadius: 5,
                  borderColor: '#D8D7D2',
                  color: '#4A4945',
                }}
              />
            </Tooltip>
          </div>
        </div>

        {/* Hàng 2: Các bộ lọc danh mục, xe, đại lý, ngày tháng */}
        <div className="saved-files-filter-row">
          <div className="saved-files-filter-item">
            <Select
              placeholder="Nguồn file"
              value={selectedSource}
              onChange={v => {
                setSelectedSource(v)
                setPage(0)
              }}
              style={{ width: '100%' }}
              allowClear
              options={[
                { value: 'ALL', label: 'Tất cả nguồn' },
                { value: 'ADMIN_LIBRARY', label: '{t("table.sourceLibrary")}' },
                { value: 'USER_SAVED', label: '{t("table.sourcePersonal")}' },
              ]}
            />
          </div>
          <div className="saved-files-filter-item">
            <Select
              placeholder="Danh mục"
              value={selectedCategory}
              onChange={v => {
                setSelectedCategory(v)
                setPage(0)
              }}
              style={{ width: '100%' }}
              allowClear
              options={categories.map(c => ({ value: c.value, label: c.label }))}
            />
          </div>

          <div className="saved-files-filter-item">
            <Select
              placeholder="Hãng xe"
              value={selectedBrand}
              onChange={v => {
                setSelectedBrand(v)
                setSelectedModel(undefined)
                setPage(0)
              }}
              style={{ width: '100%' }}
              allowClear
              options={brandTrees.map(b => ({ value: b.id, label: b.name }))}
            />
          </div>

          <div className="saved-files-filter-item">
            <Select
              placeholder="Dòng xe"
              value={selectedModel}
              onChange={v => {
                setSelectedModel(v)
                setPage(0)
              }}
              disabled={!selectedBrand}
              style={{ width: '100%' }}
              allowClear
              options={modelOptions.map(m => ({ value: m.id, label: m.name }))}
            />
          </div>

          {!isAgent && (
            <div className="saved-files-filter-item">
              <Select
                placeholder="Đại lý"
                value={selectedDealer}
                onChange={v => {
                  setSelectedDealer(v)
                  setPage(0)
                }}
                style={{ width: '100%' }}
                allowClear
                showSearch
                optionFilterProp="label"
                options={dealers.map(d => ({ value: d.id, label: d.name }))}
              />
            </div>
          )}

          {!isUser && (
            <div className="saved-files-filter-item">
              <Select
                placeholder="Người tạo"
                value={selectedUser}
              onChange={v => {
                setSelectedUser(v)
                setPage(0)
              }}
              style={{ width: '100%' }}
              allowClear
              showSearch
              optionFilterProp="label"
              options={users.map(u => ({ value: u.id, label: u.fullName || u.username }))}
              />
            </div>
          )}

          <div className="saved-files-filter-item-date">
            <RangePicker
              value={dateRange}
              onChange={dates => {
                setDateRange(dates as [dayjs.Dayjs | null, dayjs.Dayjs | null])
                setPage(0)
              }}
              style={{ width: '100%' }}
              placeholder={['Từ ngày', 'Đến ngày']}
            />
          </div>

          <div className="saved-files-filter-item">
            <Select
              placeholder="Trạng thái"
              value={selectedStatus}
              onChange={v => {
                setSelectedStatus(v)
                setPage(0)
              }}
              style={{ width: '100%' }}
              allowClear
              options={[
                { value: 'ACTIVE', label: 'Hoạt động' },
                { value: 'DELETED', label: 'Đã xoá' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Bảng dữ liệu viền nét thanh lịch (Responsive Table) */}
      <div className="saved-files-table-box">
        <Table<UserSavedFile>
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          scroll={{ x: 1280 }}
          pagination={{
            current: page + 1,
            pageSize,
            total,
            showSizeChanger: true,
            responsive: true,
            pageSizeOptions: ['20', '50', '100'],
            showTotal: t => `Tổng ${t} bản lưu`,
            onChange: (p, s) => {
              setPage(p - 1)
              setPageSize(s)
            },
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có bản lưu nào khớp bộ lọc"
              />
            ),
          }}
        />
      </div>

      {/* Drawer Xem Chi Tiết */}
      <UserSavedFileDetailDrawer
        file={selectedFileForDetail}
        open={detailOpen}
        canDownload={isAdmin}
        onClose={() => {
          setDetailOpen(false)
          setSelectedFileForDetail(null)
        }}
        onShare={(isAdmin || isUser) ? file => {
          if (file.fileSource !== 'ADMIN_LIBRARY' && file.id < 1000000000) {
            setFileToShare(file)
            setShareModalOpen(true)
          }
        } : undefined}
      />

      {/* Modal Truy Cập File Đã Chia Sẻ Cho Client B */}
      <AccessSharedFileModal
        open={accessShareOpen}
        onClose={() => setAccessShareOpen(false)}
      />

      {/* Modal Chia Sẻ File SVG */}
      <UserSavedFileShareModal
        file={fileToShare}
        open={shareModalOpen}
        onClose={() => {
          setShareModalOpen(false)
          setFileToShare(null)
        }}
      />

      {/* Modal Xem Trước SVG */}
      <UserSavedFilePreviewModal
        fileId={previewFileId}
        title={previewTitle}
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false)
          setPreviewFileId(null)
          setPreviewTitle('')
        }}
      />
    </div>
  )
}
