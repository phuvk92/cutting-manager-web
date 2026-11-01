import { useTranslation } from 'react-i18next'
import React, { useState, useEffect, useCallback, useMemo } from "react"
import {
  Modal,
  Button,
  Input,
  Typography,
  Descriptions,
  List,
  Tag,
  Popconfirm,
  Spin,
  Empty,
  message,
  Tabs,
  Form,
  DatePicker,
  Alert,
  Table,
  Space,
} from "antd"
import {
  ShareAltOutlined,
  SearchOutlined,
  KeyOutlined,
  UserOutlined,
  CopyOutlined,
  StopOutlined,
  CheckCircleOutlined,
  ShopOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons"
import type { ColumnsType } from "antd/es/table"
import { UserSavedFile, UserSvgFileShareItem } from "@/types/userSavedFile"
import { ClientShareItem } from "@/types/clientShare"
import { User } from "@/types/user"
import { userSavedFileService } from "@/services/userSavedFile/userSavedFileService"
import { clientShareService } from "@/services/clientShare/clientShareService"
import { userService } from "@/services/users/userService"
import { extractErrorMessage } from "@/utils/error"

const { Text } = Typography

const FONT = "'IBM Plex Sans', sans-serif"
const MONO = "'IBM Plex Mono', monospace"

export interface UserSavedFileShareModalProps {
  open: boolean
  file: UserSavedFile | null
  onClose: () => void
}

export const UserSavedFileShareModal: React.FC<UserSavedFileShareModalProps> = ({
  open,
  file,
  onClose,
}) => {
  const { t } = useTranslation(['savedFiles', 'common'])
  const [activeTab, setActiveTab] = useState<string>("clientShare")

  // --- CLIENT-TO-CLIENT SHARE STATE ---
  const [clientShares, setClientShares] = useState<ClientShareItem[]>([])
  const [loadingClientShares, setLoadingClientShares] = useState(false)
  const [creatingShare, setCreatingShare] = useState(false)
  const [revokingShareId, setRevokingShareId] = useState<string | null>(null)
  const [revokeReason, setRevokeReason] = useState<string>("")
  const [newlyCreatedShare, setNewlyCreatedShare] = useState<ClientShareItem | null>(null)
  const [createForm] = Form.useForm()

  // --- DIRECT USER SHARE STATE ---
  const [shares, setShares] = useState<UserSvgFileShareItem[]>([])
  const [loadingShares, setLoadingShares] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [sharingUserId, setSharingUserId] = useState<number | null>(null)
  const [revokingUserId, setRevokingUserId] = useState<number | null>(null)

  // Fetch Client-to-Client shares
  const fetchClientShares = useCallback(async () => {
    if (!file) return
    setLoadingClientShares(true)
    try {
      const data = await clientShareService.list({ fileId: file.id, size: 50 })
      setClientShares(data?.content || [])
    } catch (err) {
      console.error("Failed to load client shares", err)
      setClientShares([])
    } finally {
      setLoadingClientShares(false)
    }
  }, [file])

  // Fetch Direct User shares
  const fetchDirectShares = useCallback(async () => {
    if (!file) return
    setLoadingShares(true)
    try {
      const data = await userSavedFileService.getShares(file.id)
      setShares(data?.shares || [])
    } catch (err) {
      message.error(extractErrorMessage(err, t('shareModal.loadError')))
      setShares([])
    } finally {
      setLoadingShares(false)
    }
  }, [file, t])

  useEffect(() => {
    if (open && file) {
      fetchClientShares()
      fetchDirectShares()
      setSearchQuery("")
      setSearchResults([])
      setNewlyCreatedShare(null)
      createForm.resetFields()
    } else {
      setClientShares([])
      setShares([])
      setNewlyCreatedShare(null)
    }
  }, [open, file, fetchClientShares, fetchDirectShares, createForm])

  // Search users debounce for Direct User Share
  useEffect(() => {
    if (!searchQuery.trim() || !open || !file) {
      setSearchResults([])
      setSearching(false)
      return
    }

    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const res = await userService.getUsers({
          username: searchQuery.trim(),
          role: "USER",
          size: 20,
        })
        const filtered = (res.content || []).filter(u => u.id !== file.createdBy?.id)
        setSearchResults(filtered)
      } catch (err) {
        message.error(extractErrorMessage(err, t('shareModal.searchError')))
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery, open, file, t])

  // --- CLIENT SHARE HANDLERS ---
  const handleCreateClientShare = async (values: { password: string; expiresAt?: any; note?: string }) => {
    if (!file) return
    setCreatingShare(true)
    try {
      const created = await clientShareService.create({
        fileId: file.id,
        password: values.password.trim(),
        expiresAt: values.expiresAt ? values.expiresAt.toISOString() : undefined,
        note: values.note?.trim(),
      })
      message.success(t('clientShare.createdSuccess'))
      setNewlyCreatedShare(created)
      createForm.resetFields()
      await fetchClientShares()
    } catch (err) {
      message.error(extractErrorMessage(err, t('common:error.DEFAULT')))
    } finally {
      setCreatingShare(false)
    }
  }

  const handleRevokeClientShare = async (shareId: string) => {
    setRevokingShareId(shareId)
    try {
      await clientShareService.revoke(shareId, revokeReason.trim() || undefined)
      message.success(t('clientShare.revokeSuccess'))
      setRevokeReason("")
      await fetchClientShares()
    } catch (err) {
      message.error(extractErrorMessage(err, t('clientShare.revokeError')))
    } finally {
      setRevokingShareId(null)
    }
  }

  const handleCopyShareId = (shareId: string) => {
    navigator.clipboard.writeText(shareId)
    message.success(t('clientShare.shareIdCopied'))
  }

  // --- DIRECT SHARE HANDLERS ---
  const sharedUserIdSet = useMemo(() => {
    return new Set(
      shares
        .filter(s => s.status === "ACTIVE")
        .map(s => s.userId)
    )
  }, [shares])

  const handleDirectShare = async (targetUser: User) => {
    if (!file) return
    setSharingUserId(targetUser.id)
    try {
      await userSavedFileService.share(file.id, targetUser.id)
      message.success(t('shareModal.shareSuccess', { name: targetUser.username }))
      await fetchDirectShares()
    } catch (err) {
      message.error(extractErrorMessage(err, t('shareModal.shareError')))
    } finally {
      setSharingUserId(null)
    }
  }

  const handleDirectRevoke = async (targetUserId: number, targetName: string) => {
    if (!file) return
    setRevokingUserId(targetUserId)
    try {
      await userSavedFileService.revokeShare(file.id, targetUserId)
      message.success(t('shareModal.revokeSuccess', { name: targetName }))
      await fetchDirectShares()
    } catch (err) {
      message.error(extractErrorMessage(err, t('shareModal.revokeError')))
    } finally {
      setRevokingUserId(null)
    }
  }

  if (!file) return null


  // Columns for Client Share Table
  const clientShareColumns: ColumnsType<ClientShareItem> = [
    {
      title: t('clientShare.colShareId'),
      dataIndex: 'shareId',
      key: 'shareId',
      render: (shareId: string) => (
        <Space size={6}>
          <Text copyable style={{ fontFamily: MONO, fontWeight: 600, color: "#4F46E5" }}>
            {shareId}
          </Text>
        </Space>
      ),
    },
    {
      title: t('clientShare.colStatus'),
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        if (status === 'ACTIVE') return <Tag color="success">{t('clientShare.statusActive')}</Tag>
        if (status === 'REVOKED') return <Tag color="error">{t('clientShare.statusRevoked')}</Tag>
        return <Tag>{t('clientShare.statusExpired')}</Tag>
      },
    },
    {
      title: t('clientShare.colStats'),
      key: 'stats',
      render: (_, record) => (
        <span style={{ fontSize: 12, color: "#4B5563" }}>
          {t('clientShare.statsDetail', {
            verify: record.verifyCount,
            preview: record.previewCount,
            download: record.downloadCount,
          })}
        </span>
      ),
    },
    {
      title: t('clientShare.colCreated'),
      key: 'created',
      render: (_, record) => (
        <div style={{ fontSize: 11, fontFamily: MONO, color: "#6B7280" }}>
          <div>{new Date(record.createdAt).toLocaleString("vi-VN")}</div>
          {record.expiresAt && (
            <div style={{ color: "#D97706" }}>Hết hạn: {new Date(record.expiresAt).toLocaleDateString("vi-VN")}</div>
          )}
          {record.revokedAt && (
            <div style={{ color: "#DC2626" }}>Thu hồi: {new Date(record.revokedAt).toLocaleString("vi-VN")}</div>
          )}
        </div>
      ),
    },
    {
      title: t('clientShare.colAction'),
      key: 'action',
      render: (_, record) => {
        if (record.status === 'REVOKED') {
          return <Text type="secondary" style={{ fontSize: 12 }}>{record.revokeReason ? `Đã thu hồi (${record.revokeReason})` : "Đã thu hồi"}</Text>
        }
        return (
          <Popconfirm
            title={t('clientShare.unshareConfirmTitle')}
            description={
              <div style={{ maxWidth: 280, marginTop: 4 }}>
                <div style={{ marginBottom: 8, fontSize: 12 }}>{t('clientShare.unshareConfirmDesc')}</div>
                <Input
                  size="small"
                  placeholder={t('clientShare.revokeReasonPlaceholder')}
                  value={revokeReason}
                  onChange={e => setRevokeReason(e.target.value)}
                />
              </div>
            }
            okText={t('clientShare.unshareBtn')}
            cancelText={t('common:actions.cancel')}
            okButtonProps={{ danger: true, size: "small" }}
            cancelButtonProps={{ size: "small" }}
            onConfirm={() => handleRevokeClientShare(record.shareId)}
          >
            <Button
              danger
              type="link"
              size="small"
              icon={<StopOutlined />}
              loading={revokingShareId === record.shareId}
            >
              {t('clientShare.unshareBtn')}
            </Button>
          </Popconfirm>
        )
      },
    },
  ]

  const tabItems = [
    {
      key: "clientShare",
      label: (
        <span>
          <KeyOutlined /> {t('clientShare.tabClientShare')}
        </span>
      ),
      children: (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Form tạo mới lượt chia sẻ */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 12, color: "#1E293B" }}>
              {t('clientShare.createTitle')}
            </div>
            <Form
              form={createForm}
              layout="vertical"
              onFinish={handleCreateClientShare}
              size="small"
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Form.Item
                  name="password"
                  label={t('clientShare.passwordLabel')}
                  rules={[{ required: true, message: t('clientShare.passwordPlaceholder') }, { min: 4, message: "Tối thiểu 4 ký tự" }]}
                  extra={t('clientShare.passwordHelp')}
                  style={{ marginBottom: 8 }}
                >
                  <Input.Password placeholder={t('clientShare.passwordPlaceholder')} />
                </Form.Item>

                <Form.Item
                  name="expiresAt"
                  label={t('clientShare.expiresAtLabel')}
                  style={{ marginBottom: 8 }}
                >
                  <DatePicker showTime style={{ width: "100%" }} placeholder="Không giới hạn thời gian" />
                </Form.Item>
              </div>

              <Form.Item
                name="note"
                label={t('clientShare.noteLabel')}
                style={{ marginBottom: 12 }}
              >
                <Input placeholder={t('clientShare.notePlaceholder')} />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                icon={<ShareAltOutlined />}
                loading={creatingShare}
                style={{ background: "#4F46E5", borderColor: "#4F46E5" }}
              >
                {creatingShare ? t('clientShare.creatingBtn') : t('clientShare.createBtn')}
              </Button>
            </Form>
          </div>

          {/* Alert thông báo sau khi tạo thành công */}
          {newlyCreatedShare && (
            <Alert
              message={
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                  <div>
                    <span style={{ fontWeight: 600, marginRight: 8 }}>{t('clientShare.shareIdLabel')}</span>
                    <Text copyable style={{ fontFamily: MONO, fontSize: 15, fontWeight: 700, color: "#4F46E5" }}>
                      {newlyCreatedShare.shareId}
                    </Text>
                  </div>
                  <Button
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => handleCopyShareId(newlyCreatedShare.shareId)}
                  >
                    {t('clientShare.copyShareId')}
                  </Button>
                </div>
              }
              description={t('clientShare.shareNotice')}
              type="success"
              showIcon
              closable
              onClose={() => setNewlyCreatedShare(null)}
            />
          )}

          {/* Danh sách các lượt chia sẻ */}
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, color: "#1E293B" }}>
              {t('clientShare.listTitle')} ({clientShares.length})
            </div>
            <Table
              size="small"
              rowKey="shareId"
              columns={clientShareColumns}
              dataSource={clientShares}
              loading={loadingClientShares}
              pagination={{ pageSize: 5, size: "small" }}
              locale={{ emptyText: t('clientShare.emptyList') }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "directUserShare",
      label: (
        <span>
          <UserOutlined /> {t('clientShare.tabDirectUser')}
        </span>
      ),
      children: (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Danh sách người dùng đang được chia sẻ */}
          <div>
            <div
              style={{
                fontFamily: FONT,
                fontWeight: 600,
                fontSize: 13,
                color: "#1B1B19",
                marginBottom: 8,
              }}
            >
              <span>
                Người dùng đang được chia sẻ ({shares.filter(s => s.status === "ACTIVE").length})
              </span>
            </div>

            <div
              style={{
                border: "1px solid #E4E3DE",
                borderRadius: 6,
                background: "#FFF",
                maxHeight: 180,
                overflowY: "auto",
              }}
            >
              {loadingShares ? (
                <div style={{ padding: 24, textAlign: "center" }}>
                  <Spin size="small" />
                </div>
              ) : shares.filter(s => s.status === "ACTIVE").length === 0 ? (
                <div style={{ padding: "16px 0" }}>
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Chưa có người dùng nào được chia sẻ file này"
                  />
                </div>
              ) : (
                <List
                  size="small"
                  dataSource={shares.filter(s => s.status === "ACTIVE")}
                  renderItem={item => {
                    const targetName = item.displayName || item.username
                    return (
                      <List.Item
                        key={item.userId}
                        style={{
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: "1 1 auto" }}>
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              background: "#F1EDFC",
                              color: "#6C3BD6",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 600,
                              fontSize: 12,
                              flexShrink: 0,
                            }}
                          >
                            {targetName.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 12.5, color: "#1B1B19" }}>
                              {targetName}{" "}
                              <span style={{ fontSize: 11, color: "#8A8983", fontFamily: MONO }}>
                                (@{item.username})
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "#6E6D68",
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                flexWrap: "wrap",
                              }}
                            >
                              {item.dealerName ? (
                                <>
                                  <ShopOutlined style={{ color: "#6C3BD6" }} />
                                  <span>{item.dealerName}</span>
                                </>
                              ) : (
                                <span>{t("shareModal.noDealer")}</span>
                              )}
                              {item.sharedAt && (
                                <span style={{ color: "#8A8983", fontFamily: MONO, marginLeft: 6 }}>
                                  · {new Date(item.sharedAt).toLocaleDateString("vi-VN")}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <Popconfirm
                          title={t('shareModal.revokeConfirm', { name: targetName })}
                          okText={t("shareModal.revokeBtn")}
                          cancelText={t('common:actions.cancel')}
                          okButtonProps={{ danger: true, size: "small" }}
                          cancelButtonProps={{ size: "small" }}
                          onConfirm={() => handleDirectRevoke(item.userId, targetName)}
                        >
                          <Button
                            danger
                            type="link"
                            size="small"
                            loading={revokingUserId === item.userId}
                            icon={<CloseCircleOutlined />}
                          >
                            {t("shareModal.revokeBtn")}
                          </Button>
                        </Popconfirm>
                      </List.Item>
                    )
                  }}
                />
              )}
            </div>
          </div>

          {/* Tìm kiếm người dùng để chia sẻ trực tiếp */}
          <div>
            <div
              style={{
                fontFamily: FONT,
                fontWeight: 600,
                fontSize: 13,
                color: "#1B1B19",
                marginBottom: 8,
              }}
            >
              {t("shareModal.shareToUser")}
            </div>

            <Input
              prefix={<SearchOutlined style={{ color: "#8A8983" }} />}
              placeholder={t("shareModal.searchUserPlaceholder")}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              allowClear
              style={{ marginBottom: 8 }}
            />

            <div
              style={{
                border: "1px solid #E4E3DE",
                borderRadius: 6,
                background: "#FFF",
                maxHeight: 200,
                overflowY: "auto",
              }}
            >
              {searching ? (
                <div style={{ padding: 24, textAlign: "center" }}>
                  <Spin size="small" />
                </div>
              ) : !searchQuery.trim() ? (
                <div style={{ padding: "16px 0", textAlign: "center", color: "#8A8983", fontSize: 12 }}>
                  Nhập tên đăng nhập để tìm người dùng
                </div>
              ) : searchResults.length === 0 ? (
                <div style={{ padding: "16px 0" }}>
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t("shareModal.noUserFound")}
                  />
                </div>
              ) : (
                <List
                  size="small"
                  dataSource={searchResults}
                  renderItem={u => {
                    const isAlreadyShared = sharedUserIdSet.has(u.id)
                    const isSharing = sharingUserId === u.id
                    const displayName = u.fullName || u.username

                    return (
                      <List.Item
                        key={u.id}
                        style={{
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          background: isAlreadyShared ? "#F9F9F8" : "transparent",
                          flexWrap: "wrap",
                          gap: 8,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: "1 1 auto" }}>
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              background: isAlreadyShared ? "#EAE9E5" : "#F1EDFC",
                              color: isAlreadyShared ? "#8A8983" : "#6C3BD6",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 600,
                              fontSize: 12,
                              flexShrink: 0,
                            }}
                          >
                            {displayName.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 12.5, color: "#1B1B19" }}>
                              {displayName}{" "}
                              <span style={{ fontSize: 11, color: "#8A8983", fontFamily: MONO }}>
                                (@{u.username})
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: "#6E6D68",
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              {u.dealerName ? (
                                <>
                                  <ShopOutlined style={{ color: "#6C3BD6" }} />
                                  <span>{u.dealerName}</span>
                                </>
                              ) : (
                                <span>{t("shareModal.noDealer")}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {isAlreadyShared ? (
                          <Tag
                            icon={<CheckCircleOutlined />}
                            color="default"
                            style={{ margin: 0, fontSize: 11, color: "#6E6D68" }}
                          >
                            {t("shareModal.alreadyShared")}
                          </Tag>
                        ) : (
                          <Button
                            type="primary"
                            size="small"
                            loading={isSharing}
                            onClick={() => handleDirectShare(u)}
                            style={{
                              background: "#6C3BD6",
                              borderColor: "#6C3BD6",
                              borderRadius: 4,
                            }}
                          >
                            {isSharing ? t("shareModal.sharing") : t("shareModal.shareBtn")}
                          </Button>
                        )}
                      </List.Item>
                    )
                  }}
                />
              )}
            </div>
          </div>
        </div>
      ),
    },
  ]

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ShareAltOutlined style={{ color: "#4F46E5", fontSize: 18 }} />
          <span style={{ fontFamily: FONT, fontWeight: 600, fontSize: 16, color: "#1B1B19" }}>
            Quản lý chia sẻ file SVG
          </span>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={typeof window !== 'undefined' && window.innerWidth < 740 ? '96vw' : 780}
      style={{ top: 20 }}
      footer={[
        <Button key="close" onClick={onClose} style={{ borderRadius: 6 }}>
          Đóng
        </Button>,
      ]}
      destroyOnClose
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
        {/* Thông tin tóm tắt file */}
        <div
          style={{
            background: "#FBFBFA",
            border: "1px solid #E4E3DE",
            borderRadius: 6,
            padding: 10,
          }}
        >
          <Descriptions size="small" column={{ xs: 1, sm: 2 }} bordered>
            <Descriptions.Item label="File" span={2}>
              <span
                style={{
                  fontFamily: FONT,
                  fontWeight: 600,
                  fontSize: 13,
                  color: "#4F46E5",
                }}
              >
                {file.fileName}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="Người tạo">
              <span style={{ fontWeight: 500, color: "#1B1B19" }}>
                {file.createdBy?.displayName || file.createdBy?.username || "—"}
              </span>{" "}
              {file.createdBy?.username && (
                <span style={{ fontSize: 11, color: "#8A8983", fontFamily: MONO }}>
                  (@{file.createdBy.username})
                </span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="Danh mục kho mẫu & part">
              {file.category?.name ? (
                <span
                  style={{
                    display: "inline-block",
                    padding: "1px 7px",
                    background: "#F1EDFC",
                    border: "1px solid #C9B6F5",
                    borderRadius: 4,
                    font: `500 11px ${FONT}`,
                    color: "#5B2BB0",
                  }}
                >
                  {file.category.name}
                </span>
              ) : (
                <Text type="secondary">—</Text>
              )}
            </Descriptions.Item>
          </Descriptions>
        </div>

        {/* Tabs: Client A -> B (Share ID & Password) vs Direct User Share */}
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </div>
    </Modal>
  )
}
