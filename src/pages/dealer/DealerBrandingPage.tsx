import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Modal, Skeleton, Tooltip, message } from 'antd'
import { DeleteOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import axios from 'axios'
import { DealerSubHeader } from '@/components/dealerPortal/DealerSubHeader'
import { DealerNotLinkedNotice } from '@/components/dealerPortal/DealerNotLinkedNotice'
import { dealerPortalService } from '@/services/dealers/dealerPortalService'
import { dealerLogoService } from '@/services/dealers/dealerLogoService'
import {
  BrandingThemeMode,
  DealerBrandingAssetSlot,
  DealerBrandingV2,
} from '@/types/dealerPortal'
import { useAuthStore } from '@/stores/authStore'
import { extractApiError } from '@/utils/error'

const PRIMARY_COLORS = ['#2563C9', '#7C3AED', '#2E7D5B', '#C2452D', '#35342F']
const SECONDARY_COLORS = ['#F0A32A', '#2E7D5B', '#7C3AED', '#C2452D', '#35342F']

function getInitials(name?: string | null): string {
  const clean = (name || 'PC').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}

export const DealerBrandingPage: React.FC = () => {
  const { user } = useAuthStore()
  const [branding, setBranding] = useState<DealerBrandingV2 | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notLinked, setNotLinked] = useState(false)

  // Form states
  const [displayName, setDisplayName] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#2563C9')
  const [secondaryColor, setSecondaryColor] = useState('#F0A32A')
  const [receiptFooter, setReceiptFooter] = useState('')
  const [slogan, setSlogan] = useState('')
  const [hotline, setHotline] = useState('')
  const [theme, setTheme] = useState<BrandingThemeMode>('system')
  const [showDealerNameNextToLogo, setShowDealerNameNextToLogo] = useState(true)
  const [printLogoOnReceipt, setPrintLogoOnReceipt] = useState(false)
  const [watermarkPdf, setWatermarkPdf] = useState(false)
  const [allowWorkerThemeToggle, setAllowWorkerThemeToggle] = useState(false)

  // Preview image blob URLs
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [loginBgUrl, setLoginBgUrl] = useState<string | null>(null)
  const [watermarkUrl, setWatermarkUrl] = useState<string | null>(null)
  const [appIconUrl, setAppIconUrl] = useState<string | null>(null)

  const logoInputRef = useRef<HTMLInputElement>(null)
  const loginBgInputRef = useRef<HTMLInputElement>(null)
  const watermarkInputRef = useRef<HTMLInputElement>(null)
  const appIconInputRef = useRef<HTMLInputElement>(null)

  const replaceUrl = (
    setter: React.Dispatch<React.SetStateAction<string | null>>,
    next: string | null
  ) => {
    setter(prev => {
      if (prev) URL.revokeObjectURL(prev)
      return next
    })
  }

  const syncAssetPreviews = useCallback(async (data: DealerBrandingV2, signal?: AbortSignal) => {
    if (data.hasLogo) {
      try {
        const blob = await dealerLogoService.fetchMyLogoBlob({ version: data.logoVersion, signal })
        replaceUrl(setLogoUrl, URL.createObjectURL(blob))
      } catch {
        replaceUrl(setLogoUrl, null)
      }
    } else {
      replaceUrl(setLogoUrl, null)
    }

    const loadSlot = async (
      has: boolean,
      slot: DealerBrandingAssetSlot,
      setter: React.Dispatch<React.SetStateAction<string | null>>
    ) => {
      if (!has) {
        replaceUrl(setter, null)
        return
      }
      try {
        const url = await dealerPortalService.fetchBrandingAssetBlobUrl(slot, signal)
        replaceUrl(setter, url)
      } catch {
        replaceUrl(setter, null)
      }
    }

    await Promise.all([
      loadSlot(data.hasLoginBg, 'login-bg', setLoginBgUrl),
      loadSlot(data.hasWatermark, 'watermark', setWatermarkUrl),
      loadSlot(data.hasAppIcon, 'app-icon', setAppIconUrl),
    ])
  }, [])

  const applyBrandingToForm = useCallback((data: DealerBrandingV2) => {
    setBranding(data)
    setDisplayName(data.displayName || data.dealerName || '')
    setPrimaryColor(data.primaryColor || '#2563C9')
    setSecondaryColor(data.secondaryColor || '#F0A32A')
    setReceiptFooter(data.receiptFooter || '')
    setSlogan(data.slogan || '')
    setHotline(data.hotline || '')
    setTheme(data.theme || 'system')
    setShowDealerNameNextToLogo(data.showDealerNameNextToLogo)
    setPrintLogoOnReceipt(data.printLogoOnReceipt)
    setWatermarkPdf(data.watermarkPdf)
    setAllowWorkerThemeToggle(data.allowWorkerThemeToggle)
  }, [])

  const loadBranding = useCallback(
    async (signal?: AbortSignal) => {
      if (!user?.dealerId) {
        setNotLinked(true)
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      setNotLinked(false)
      try {
        const res = await dealerPortalService.getMyBranding(signal)
        applyBrandingToForm(res)
        await syncAssetPreviews(res, signal)
      } catch (err) {
        if (axios.isCancel(err)) return
        const apiErr = extractApiError(err, 'Không thể tải cấu hình nhận diện riêng')
        if (apiErr.code === 'DEALER_NOT_LINKED') {
          setNotLinked(true)
        }
        setError(apiErr.message)
      } finally {
        setLoading(false)
      }
    },
    [user?.dealerId, applyBrandingToForm, syncAssetPreviews]
  )

  useEffect(() => {
    const controller = new AbortController()
    loadBranding(controller.signal)
    return () => controller.abort()
  }, [loadBranding])

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await dealerPortalService.updateMyBranding({
        displayName: displayName.trim() || null,
        slogan: slogan.trim() || null,
        hotline: hotline.trim() || null,
        primaryColor,
        secondaryColor,
        theme,
        receiptFooter: receiptFooter.trim() || null,
        showDealerNameNextToLogo,
        printLogoOnReceipt,
        watermarkPdf,
        allowWorkerThemeToggle,
      })
      applyBrandingToForm(updated)
      message.success('Đã lưu cấu hình nhận diện riêng')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể lưu cấu hình nhận diện').message)
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefault = () => {
    Modal.confirm({
      title: 'Khôi phục nhận diện mặc định PCUT?',
      content: 'Toàn bộ cấu hình màu sắc, khẩu hiệu và hình ảnh tuỳ chỉnh sẽ quay về mặc định của PCUT.',
      okText: 'Khôi phục mặc định',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: async () => {
        setResetting(true)
        try {
          if (branding?.hasLogo) {
            await dealerLogoService.deleteMyLogo()
            window.dispatchEvent(new CustomEvent('dealer:refresh-logo'))
          }
          const res = await dealerPortalService.resetMyBranding()
          applyBrandingToForm(res)
          await syncAssetPreviews(res)
          message.success('Đã khôi phục nhận diện mặc định')
        } catch (err) {
          message.error(extractApiError(err, 'Không thể khôi phục nhận diện mặc định').message)
        } finally {
          setResetting(false)
        }
      },
    })
  }

  const handleLogoUpload = async (file: File) => {
    setUploadingSlot('logo')
    try {
      await dealerLogoService.uploadMyLogo(file)
      window.dispatchEvent(new CustomEvent('dealer:refresh-logo'))
      const res = await dealerPortalService.getMyBranding()
      applyBrandingToForm(res)
      await syncAssetPreviews(res)
      message.success('Đã cập nhật Logo xưởng')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể tải Logo lên').message)
    } finally {
      setUploadingSlot(null)
    }
  }

  const handleDeleteLogo = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setUploadingSlot('logo')
    try {
      await dealerLogoService.deleteMyLogo()
      window.dispatchEvent(new CustomEvent('dealer:refresh-logo'))
      const res = await dealerPortalService.getMyBranding()
      applyBrandingToForm(res)
      await syncAssetPreviews(res)
      message.success('Đã xoá Logo xưởng')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể xoá Logo').message)
    } finally {
      setUploadingSlot(null)
    }
  }

  const handleDownloadLogo = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const blob = await dealerLogoService.fetchMyLogoBlob({
        download: true,
        version: branding?.logoVersion,
      })
      dealerLogoService.triggerBlobDownload(blob, branding?.logoFilename || 'dealer-logo.png')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể tải xuống Logo').message)
    }
  }

  const handleAssetUpload = async (slot: DealerBrandingAssetSlot, file: File) => {
    setUploadingSlot(slot)
    try {
      const res = await dealerPortalService.uploadBrandingAsset(slot, file)
      applyBrandingToForm(res)
      await syncAssetPreviews(res)
      message.success('Đã tải hình ảnh tuỳ chỉnh lên')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể tải hình ảnh lên').message)
    } finally {
      setUploadingSlot(null)
    }
  }

  const handleDeleteAsset = async (slot: DealerBrandingAssetSlot, e: React.MouseEvent) => {
    e.stopPropagation()
    setUploadingSlot(slot)
    try {
      const res = await dealerPortalService.deleteBrandingAsset(slot)
      applyBrandingToForm(res)
      await syncAssetPreviews(res)
      message.success('Đã xoá hình ảnh tuỳ chỉnh')
    } catch (err) {
      message.error(extractApiError(err, 'Không thể xoá hình ảnh').message)
    } finally {
      setUploadingSlot(null)
    }
  }

  const previewDark = theme !== 'light'
  const previewTitle = displayName.trim() || branding?.dealerName || 'PCUT'
  const toggles = [
    {
      key: 'showDealerNameNextToLogo',
      label: 'Hiện tên xưởng cạnh logo',
      hint: 'Trên thanh tiêu đề app và màn đăng nhập',
      value: showDealerNameNextToLogo,
      onChange: setShowDealerNameNextToLogo,
    },
    {
      key: 'printLogoOnReceipt',
      label: 'In logo lên phiếu giao xe',
      hint: 'Áp dụng cho phiếu và báo giá xuất từ app',
      value: printLogoOnReceipt,
      onChange: setPrintLogoOnReceipt,
    },
    {
      key: 'watermarkPdf',
      label: 'Watermark lên file PDF xuất ra',
      hint: 'Chống lộ file thiết kế ra ngoài xưởng',
      value: watermarkPdf,
      onChange: setWatermarkPdf,
    },
    {
      key: 'allowWorkerThemeToggle',
      label: 'Cho thợ đổi giao diện tối/sáng',
      hint: 'Nếu tắt, thợ dùng đúng giao diện xưởng chọn',
      value: allowWorkerThemeToggle,
      onChange: setAllowWorkerThemeToggle,
    },
  ]

  const renderAssetSlot = (
    slot: DealerBrandingAssetSlot,
    title: string,
    placeholder: string,
    previewUrl: string | null,
    inputRef: React.RefObject<HTMLInputElement | null>,
    fit: 'cover' | 'contain'
  ) => (
    <div>
      <div style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68', marginBottom: 7 }}>
        {title}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp"
        style={{ display: 'none' }}
        onChange={e => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) handleAssetUpload(slot, f)
        }}
      />
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault()
          const f = e.dataTransfer.files?.[0]
          if (f) handleAssetUpload(slot, f)
        }}
        style={{
          position: 'relative',
          height: 104,
          border: '1px dashed #D8D7D2',
          borderRadius: 6,
          background: '#FFFFFF',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          padding: previewUrl ? 4 : 10,
          textAlign: 'center',
        }}
      >
        {uploadingSlot === slot ? (
          <span style={{ fontSize: 11.5, color: '#6C3BD6' }}>Đang tải lên...</span>
        ) : previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt={title}
              style={{ width: '100%', height: '100%', objectFit: fit, borderRadius: 4 }}
            />
            <Tooltip title="Xoá ảnh">
              <button
                type="button"
                onClick={e => handleDeleteAsset(slot, e)}
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 5,
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  border: '1px solid #D8D7D2',
                  background: 'rgba(255,255,255,0.92)',
                  color: '#C2452D',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <DeleteOutlined style={{ fontSize: 11 }} />
              </button>
            </Tooltip>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <UploadOutlined style={{ color: '#A3A29C', fontSize: 14 }} />
            <span style={{ font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
              {placeholder}
            </span>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <DealerSubHeader title="Nhận diện riêng" subtitle="Logo và màu hiển thị trên app của thợ" />

      <div style={{ flex: 1, padding: '20px 24px 32px' }}>
        {notLinked ? (
          <DealerNotLinkedNotice message={error} />
        ) : error && !branding ? (
          <div
            style={{
              padding: 16,
              background: '#FAE7E3',
              border: '1px solid #F2C6BD',
              borderRadius: 6,
              color: '#A93823',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{error}</span>
            <Button size="small" onClick={() => loadBranding()}>
              Thử lại
            </Button>
          </div>
        ) : loading && !branding ? (
          <Skeleton active paragraph={{ rows: 8 }} />
        ) : (
          <div className="pcut-dp-split-side">
            {/* LEFT COLUMN: 3 Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Card 1: Nhận diện của xưởng */}
              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                  Nhận diện của xưởng
                </div>
                <div style={{ marginTop: 4, font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Áp dụng cho app của thợ thuộc xưởng bạn.
                </div>

                <div className="pcut-dp-brand-top" style={{ marginTop: 16 }}>
                  {/* Logo Upload Slot */}
                  <div>
                    <div
                      style={{
                        font: "400 11.5px 'IBM Plex Sans', sans-serif",
                        color: '#6E6D68',
                        marginBottom: 7,
                      }}
                    >
                      Logo xưởng
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg"
                      style={{ display: 'none' }}
                      onChange={e => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (f) handleLogoUpload(f)
                      }}
                    />
                    <div
                      onClick={() => logoInputRef.current?.click()}
                      onDragOver={e => e.preventDefault()}
                      onDrop={e => {
                        e.preventDefault()
                        const f = e.dataTransfer.files?.[0]
                        if (f) handleLogoUpload(f)
                      }}
                      style={{
                        position: 'relative',
                        height: 96,
                        border: '1px dashed #D8D7D2',
                        borderRadius: 6,
                        background: '#FFFFFF',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: logoUrl ? 6 : 10,
                        textAlign: 'center',
                      }}
                    >
                      {uploadingSlot === 'logo' ? (
                        <span style={{ fontSize: 11.5, color: '#6C3BD6' }}>Đang xử lý...</span>
                      ) : logoUrl ? (
                        <>
                          <img
                            src={logoUrl}
                            alt="Logo xưởng"
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                          />
                          <div style={{ position: 'absolute', top: 4, right: 4, display: 'flex', gap: 4 }}>
                            <Tooltip title="Tải xuống logo">
                              <button
                                type="button"
                                onClick={handleDownloadLogo}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 4,
                                  border: '1px solid #D8D7D2',
                                  background: 'rgba(255,255,255,0.92)',
                                  color: '#35342F',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <DownloadOutlined style={{ fontSize: 11 }} />
                              </button>
                            </Tooltip>
                            <Tooltip title="Xoá logo">
                              <button
                                type="button"
                                onClick={handleDeleteLogo}
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 4,
                                  border: '1px solid #D8D7D2',
                                  background: 'rgba(255,255,255,0.92)',
                                  color: '#C2452D',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <DeleteOutlined style={{ fontSize: 11 }} />
                              </button>
                            </Tooltip>
                          </div>
                        </>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                          <UploadOutlined style={{ color: '#A3A29C', fontSize: 14 }} />
                          <span style={{ font: "400 11px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                            Kéo logo PNG nền trong suốt
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Inputs */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                        Tên hiển thị trên app
                      </span>
                      <input
                        value={displayName}
                        onChange={e => setDisplayName(e.target.value)}
                        placeholder={branding?.dealerName || 'Tên xưởng'}
                        style={{
                          padding: '8px 10px',
                          border: '1px solid #D8D7D2',
                          borderRadius: 4,
                          background: '#FFFFFF',
                          outline: 'none',
                          font: "400 12.5px 'IBM Plex Sans', sans-serif",
                          color: '#1B1B19',
                        }}
                      />
                    </label>

                    <div>
                      <div
                        style={{
                          font: "400 11.5px 'IBM Plex Sans', sans-serif",
                          color: '#6E6D68',
                          marginBottom: 7,
                        }}
                      >
                        Màu chủ đạo
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {PRIMARY_COLORS.map(hex => {
                          const selected = primaryColor === hex
                          return (
                            <button
                              key={hex}
                              type="button"
                              aria-label={`Chọn màu chủ đạo ${hex}`}
                              onClick={() => setPrimaryColor(hex)}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 5,
                                border: 0,
                                background: hex,
                                cursor: 'pointer',
                                boxShadow: selected ? `0 0 0 2px #FBFBFA, 0 0 0 3.5px ${hex}` : 'none',
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                        Thông tin in trên phiếu giao xe
                      </span>
                      <input
                        value={receiptFooter}
                        onChange={e => setReceiptFooter(e.target.value)}
                        placeholder="Ví dụ: Decal Ô Tô Sài Gòn · 0908 xxx xxx · Địa chỉ"
                        style={{
                          padding: '8px 10px',
                          border: '1px solid #D8D7D2',
                          borderRadius: 4,
                          background: '#FFFFFF',
                          outline: 'none',
                          font: "400 12.5px 'IBM Plex Sans', sans-serif",
                          color: '#1B1B19',
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 14,
                    borderTop: '1px solid #EFEEEA',
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    className="pcut-dp-btn-primary"
                    onClick={handleSave}
                    disabled={saving || resetting}
                  >
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                  <button
                    type="button"
                    className="pcut-dp-btn-secondary"
                    onClick={handleResetDefault}
                    disabled={saving || resetting}
                  >
                    {resetting ? 'Đang khôi phục...' : 'Dùng nhận diện mặc định'}
                  </button>
                </div>
              </div>

              {/* Card 2: Hình ảnh tuỳ chỉnh */}
              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                  Hình ảnh tuỳ chỉnh
                </div>
                <div style={{ marginTop: 4, font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#8A8983' }}>
                  Thay các hình mặc định của hệ thống bằng hình của xưởng.
                </div>

                <div className="pcut-dp-grid-3" style={{ marginTop: 16 }}>
                  {renderAssetSlot(
                    'login-bg',
                    'Ảnh nền màn đăng nhập',
                    '1400×1000, nền tối',
                    loginBgUrl,
                    loginBgInputRef,
                    'cover'
                  )}
                  {renderAssetSlot(
                    'watermark',
                    'Watermark lên file xuất',
                    'PNG mờ, nền trong suốt',
                    watermarkUrl,
                    watermarkInputRef,
                    'contain'
                  )}
                  {renderAssetSlot(
                    'app-icon',
                    'Biểu tượng app (icon)',
                    '256×256, vuông',
                    appIconUrl,
                    appIconInputRef,
                    'contain'
                  )}
                </div>
              </div>

              {/* Card 3: Nội dung hiển thị */}
              <div
                style={{
                  padding: 18,
                  background: '#FBFBFA',
                  border: '1px solid #E4E3DE',
                  borderRadius: 6,
                }}
              >
                <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                  Nội dung hiển thị
                </div>

                <div className="pcut-dp-grid-2" style={{ marginTop: 14 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Khẩu hiệu dưới logo
                    </span>
                    <input
                      value={slogan}
                      onChange={e => setSlogan(e.target.value)}
                      placeholder="Ví dụ: Dán phim chuẩn xưởng, bảo hành 5 năm"
                      style={{
                        padding: '8px 10px',
                        border: '1px solid #D8D7D2',
                        borderRadius: 4,
                        background: '#FFFFFF',
                        outline: 'none',
                        font: "400 12.5px 'IBM Plex Sans', sans-serif",
                        color: '#1B1B19',
                      }}
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Hotline hỗ trợ hiện trong app
                    </span>
                    <input
                      value={hotline}
                      onChange={e => setHotline(e.target.value)}
                      placeholder="Ví dụ: 0908 214 776"
                      style={{
                        padding: '8px 10px',
                        border: '1px solid #D8D7D2',
                        borderRadius: 4,
                        background: '#FFFFFF',
                        outline: 'none',
                        font: "400 12.5px 'IBM Plex Sans', sans-serif",
                        color: '#1B1B19',
                      }}
                    />
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Màu phụ (nút và nhấn mạnh)
                    </span>
                    <div style={{ display: 'flex', gap: 8, padding: '4px 0' }}>
                      {SECONDARY_COLORS.map(hex => {
                        const selected = secondaryColor === hex
                        return (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Chọn màu phụ ${hex}`}
                            onClick={() => setSecondaryColor(hex)}
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 5,
                              border: 0,
                              background: hex,
                              cursor: 'pointer',
                              boxShadow: selected ? `0 0 0 2px #FBFBFA, 0 0 0 3.5px ${hex}` : 'none',
                            }}
                          />
                        )
                      })}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ font: "400 11.5px 'IBM Plex Sans', sans-serif", color: '#6E6D68' }}>
                      Giao diện app cho thợ
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {(
                        [
                          { val: 'dark', label: 'Nền tối' },
                          { val: 'light', label: 'Nền sáng' },
                          { val: 'system', label: 'Theo máy' },
                        ] as const
                      ).map(opt => {
                        const active = theme === opt.val
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setTheme(opt.val)}
                            style={{
                              flex: 1,
                              padding: '7px 10px',
                              border: active ? '1px solid #D6C7F7' : '1px solid #D8D7D2',
                              borderRadius: 4,
                              background: active ? '#F1EDFC' : '#FFFFFF',
                              textAlign: 'center',
                              font: active
                                ? "500 11.5px 'IBM Plex Sans', sans-serif"
                                : "400 11.5px 'IBM Plex Sans', sans-serif",
                              color: active ? '#5B2BB0' : '#6E6D68',
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* 4 Toggles */}
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 14,
                    borderTop: '1px solid #EFEEEA',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 11,
                  }}
                >
                  {toggles.map(item => (
                    <div
                      key={item.key}
                      onClick={() => item.onChange(!item.value)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ font: "500 12px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                          {item.label}
                        </div>
                        <div
                          style={{
                            marginTop: 2,
                            font: "400 11px 'IBM Plex Sans', sans-serif",
                            color: '#8A8983',
                          }}
                        >
                          {item.hint}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.value}
                        onClick={e => {
                          e.stopPropagation()
                          item.onChange(!item.value)
                        }}
                        style={{
                          width: 34,
                          height: 19,
                          flex: 'none',
                          borderRadius: 10,
                          border: 0,
                          background: item.value ? '#7C3AED' : '#DCDAD4',
                          padding: 2,
                          display: 'flex',
                          justifyContent: item.value ? 'flex-end' : 'flex-start',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease',
                        }}
                      >
                        <span
                          style={{
                            width: 15,
                            height: 15,
                            borderRadius: '50%',
                            background: '#FFFFFF',
                          }}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Live App Preview */}
            <div
              style={{
                padding: 16,
                background: '#FBFBFA',
                border: '1px solid #E4E3DE',
                borderRadius: 6,
              }}
            >
              <div style={{ font: "600 12.5px 'IBM Plex Sans', sans-serif", color: '#1B1B19' }}>
                Xem trước trên app thợ
              </div>

              <div
                style={{
                  marginTop: 12,
                  border: '1px solid #D8D7D2',
                  borderRadius: 6,
                  overflow: 'hidden',
                  background: previewDark ? '#17161A' : '#FFFFFF',
                  backgroundImage: loginBgUrl
                    ? `linear-gradient(${previewDark ? 'rgba(23,22,26,0.78)' : 'rgba(255,255,255,0.86)'}, ${previewDark ? 'rgba(23,22,26,0.9)' : 'rgba(255,255,255,0.94)'}), url(${loginBgUrl})`
                    : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 12px',
                    borderBottom: `1px solid ${previewDark ? '#2C2B32' : '#E4E3DE'}`,
                  }}
                >
                  {logoUrl || appIconUrl ? (
                    <img
                      src={logoUrl || appIconUrl || undefined}
                      alt="Preview logo"
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 4,
                        objectFit: 'contain',
                        background: '#FFFFFF',
                      }}
                    />
                  ) : (
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 4,
                        background: primaryColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        font: "600 9px 'IBM Plex Sans', sans-serif",
                        color: '#FFFFFF',
                      }}
                    >
                      {getInitials(previewTitle)}
                    </span>
                  )}
                  {showDealerNameNextToLogo && (
                    <span
                      title={previewTitle}
                      style={{
                        font: "600 12px 'IBM Plex Sans', sans-serif",
                        color: previewDark ? '#F4F3F0' : '#1B1B19',
                        minWidth: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {previewTitle}
                    </span>
                  )}
                  <span
                    style={{
                      marginLeft: 'auto',
                      flex: 'none',
                      font: "400 10px 'IBM Plex Mono', monospace",
                      color: previewDark ? '#6B6975' : '#8A8983',
                    }}
                  >
                    v1.0.0
                  </span>
                </div>

                <div style={{ padding: '18px 14px 20px' }}>
                  <div
                    style={{
                      font: "600 13px 'IBM Plex Sans', sans-serif",
                      color: previewDark ? '#F4F3F0' : '#1B1B19',
                    }}
                  >
                    Đăng nhập
                  </div>
                  {slogan.trim() && (
                    <div
                      style={{
                        marginTop: 4,
                        font: "400 11px 'IBM Plex Sans', sans-serif",
                        color: previewDark ? '#A3A2AC' : '#6E6D68',
                      }}
                    >
                      {slogan}
                    </div>
                  )}
                  <div
                    style={{
                      marginTop: 10,
                      height: 30,
                      border: `1px solid ${previewDark ? '#34333B' : '#D8D7D2'}`,
                      borderRadius: 5,
                      background: previewDark ? '#232228' : '#F8F7F4',
                    }}
                  />
                  <div
                    style={{
                      marginTop: 8,
                      height: 30,
                      border: `1px solid ${previewDark ? '#34333B' : '#D8D7D2'}`,
                      borderRadius: 5,
                      background: previewDark ? '#232228' : '#F8F7F4',
                    }}
                  />
                  <div
                    style={{
                      marginTop: 10,
                      height: 30,
                      borderRadius: 5,
                      background: primaryColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      font: "500 11.5px 'IBM Plex Sans', sans-serif",
                      color: '#FFFFFF',
                    }}
                  >
                    Đăng nhập
                  </div>
                  {hotline.trim() && (
                    <div
                      style={{
                        marginTop: 10,
                        font: "400 10.5px 'IBM Plex Sans', sans-serif",
                        color: secondaryColor || primaryColor,
                        textAlign: 'center',
                      }}
                    >
                      Hỗ trợ: {hotline}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  marginTop: 12,
                  font: "400 11px/1.6 'IBM Plex Sans', sans-serif",
                  color: '#8A8983',
                }}
              >
                Quản trị hệ thống có thể khoá tuỳ chỉnh này nếu gói cước của bạn không bao gồm nhận diện
                riêng.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
