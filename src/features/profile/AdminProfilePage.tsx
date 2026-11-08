import React, { useEffect, useState, useRef } from 'react'
import {
  Card,
  Row,
  Col,
  Tabs,
  Form,
  Input,
  Button,
  Tag,
  Typography,
  Divider,
  Switch,
  Select,
  message,
  Spin,
  Space,
  Alert,
} from 'antd'
import {
  UserOutlined,
  SettingOutlined,
  SafetyCertificateOutlined,
  MailOutlined,
  PhoneOutlined,
  LockOutlined,
  UploadOutlined,
  CheckOutlined,
  GlobalOutlined,
  ClockCircleOutlined,
  DesktopOutlined,
  KeyOutlined,
  CheckCircleFilled,
} from '@ant-design/icons'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/authStore'
import { useLocaleStore, SupportedLocale } from '@/stores/localeStore'
import { authService } from '@/services/auth/authService'
import { User } from '@/types/user'
import { formatDateTime } from '@/utils/formatters'

const { Text, Title, Paragraph } = Typography

export const AdminProfilePage: React.FC = () => {
  const { t } = useTranslation(['profile', 'nav', 'common'])
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user: authUser, updateUserSummary } = useAuthStore()
  const { locale, setLocale } = useLocaleStore()

  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [userData, setUserData] = useState<User | null>(null)

  // Profile Form
  const [profileForm] = Form.useForm()
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Settings
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLocale>(locale)
  const [timezone, setTimezone] = useState<string>('Asia/Ho_Chi_Minh')
  const [notifSecurity, setNotifSecurity] = useState(true)
  const [notifShares, setNotifShares] = useState(true)
  const [notifDealers, setNotifDealers] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)

  // Password Form
  const [passwordForm] = Form.useForm()

  const activeTab = searchParams.get('tab') || 'profile'

  const handleTabChange = (key: string) => {
    setSearchParams({ tab: key })
  }

  // Synchronize language state when global locale changes
  useEffect(() => {
    setSelectedLanguage(locale)
  }, [locale])

  // Load user data
  const loadProfile = async () => {
    setLoading(true)
    try {
      const data = await authService.getCurrentUser()
      setUserData(data)
      setAvatarPreview(data.avatar || null)
      profileForm.setFieldsValue({
        fullName: data.fullName || '',
        phone: data.phone || '',
        username: data.username,
        email: data.email,
        role: data.role,
      })
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('messages.loadProfileError', { ns: 'profile' }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
    try {
      const raw = localStorage.getItem('cutting_user_notif_prefs')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed.timezone) setTimezone(parsed.timezone)
        if (typeof parsed.notifSecurity === 'boolean') setNotifSecurity(parsed.notifSecurity)
        if (typeof parsed.notifShares === 'boolean') setNotifShares(parsed.notifShares)
        if (typeof parsed.notifDealers === 'boolean') setNotifDealers(parsed.notifDealers)
      }
    } catch {
      // ignore
    }
  }, [])

  // Handle avatar upload with security checks
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      message.error(t('messages.avatarTypeInvalid', { ns: 'profile' }))
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      message.error(t('messages.avatarSizeExceeded', { ns: 'profile' }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setAvatarPreview(result)
    }
    reader.readAsDataURL(file)
  }

  // Save profile changes
  const handleSaveProfile = async (values: any) => {
    setSavingProfile(true)
    try {
      const updated = await authService.updateProfile({
        fullName: values.fullName,
        phone: values.phone,
        avatar: avatarPreview || undefined,
      })
      setUserData(updated)
      updateUserSummary({
        fullName: updated.fullName,
        avatar: updated.avatar,
      })
      message.success(t('messages.profileSuccess', { ns: 'profile' }))
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('messages.profileError', { ns: 'profile' }))
    } finally {
      setSavingProfile(false)
    }
  }

  // Reset profile form
  const handleResetProfile = () => {
    if (userData) {
      profileForm.setFieldsValue({
        fullName: userData.fullName || '',
        phone: userData.phone || '',
      })
      setAvatarPreview(userData.avatar || null)
    }
  }

  // Save account settings
  const handleSaveSettings = () => {
    setSavingSettings(true)
    try {
      if (selectedLanguage !== locale) {
        setLocale(selectedLanguage)
      }
      const prefs = {
        timezone,
        notifSecurity,
        notifShares,
        notifDealers,
      }
      localStorage.setItem('cutting_user_notif_prefs', JSON.stringify(prefs))
      message.success(t('messages.settingsSuccess', { ns: 'profile' }))
    } catch (err: any) {
      message.error(t('messages.settingsError', { ns: 'profile' }))
    } finally {
      setSavingSettings(false)
    }
  }

  // Change password
  const handleChangePassword = async (values: any) => {
    setChangingPassword(true)
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      })
      message.success(t('messages.passwordSuccess', { ns: 'profile' }))
      passwordForm.resetFields()
    } catch (err: any) {
      message.error(err?.response?.data?.message || t('messages.passwordError', { ns: 'profile' }))
    } finally {
      setChangingPassword(false)
    }
  }

  const roleNameMap: Record<string, string> = {
    ADMIN: t('roles.ADMIN', { ns: 'common' }),
    AGENT: t('roles.AGENT', { ns: 'common' }),
    USER: t('roles.USER', { ns: 'common' }),
  }

  const userRoleDisplay = userData?.role ? roleNameMap[userData.role] || userData.role : t('roles.ADMIN', { ns: 'common' })
  const userInitials = (userData?.username?.substring(0, 2) || authUser?.username?.substring(0, 2) || 'AD').toUpperCase()

  return (
    <div style={{ maxWidth: 1140, margin: '0 auto', paddingBottom: 48 }}>
      {/* Page Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748B', marginBottom: 4 }}>
          <span style={{ cursor: 'pointer', color: '#2563EB' }} onClick={() => navigate('/dashboard')}>
            {t('breadcrumb.home', { ns: 'profile' })}
          </span>
          <span>/</span>
          <span style={{ color: '#111827', fontWeight: 500 }}>{t('breadcrumb.profile', { ns: 'profile' })}</span>
        </div>
        <Title level={4} style={{ margin: 0, color: '#111827', fontWeight: 700 }}>
          {t('header.title', { ns: 'profile' })}
        </Title>
        <Text style={{ fontSize: 13, color: '#64748B' }}>
          {t('header.subtitle', { ns: 'profile' })}
        </Text>
      </div>

      {loading ? (
        <Card style={{ borderRadius: 12, border: '1px solid #E5E7EB', textAlign: 'center', padding: 60 }}>
          <Spin size="large" tip={t('loading', { ns: 'profile' })} />
        </Card>
      ) : (
        <>
          {/* Top Profile Summary Card */}
          <Card
            style={{
              borderRadius: 12,
              border: '1px solid #E5E7EB',
              background: '#FFFFFF',
              marginBottom: 20,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            }}
            styles={{ body: { padding: 24 } }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
              {/* Avatar section */}
              <div style={{ position: 'relative' }}>
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={userData?.username}
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid #EFF6FF',
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.15)',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 32,
                      fontWeight: 700,
                      color: '#FFFFFF',
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                    }}
                  >
                    {userInitials}
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                  onChange={handleAvatarFileChange}
                />
              </div>

              {/* Basic Meta */}
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Title level={3} style={{ margin: 0, color: '#111827', fontWeight: 700 }}>
                    {userData?.fullName || userData?.username}
                  </Title>
                  <Tag color="blue" style={{ borderRadius: 6, fontWeight: 600, padding: '2px 8px' }}>
                    {userRoleDisplay}
                  </Tag>
                  <Tag color="success" style={{ borderRadius: 6, fontWeight: 500, padding: '2px 8px' }}>
                    <CheckCircleFilled style={{ marginRight: 4 }} />
                    {t('summary.active', { ns: 'profile' })}
                  </Tag>
                </div>

                <div style={{ marginTop: 6, display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#64748B' }}>
                  <span>
                    <UserOutlined style={{ marginRight: 6, color: '#94A3B8' }} />
                    {t('summary.username', { ns: 'profile' })}: <strong style={{ color: '#111827' }}>{userData?.username}</strong>
                  </span>
                  <span>
                    <MailOutlined style={{ marginRight: 6, color: '#94A3B8' }} />
                    {t('summary.email', { ns: 'profile' })}: <strong style={{ color: '#111827' }}>{userData?.email}</strong>
                  </span>
                  {userData?.phone && (
                    <span>
                      <PhoneOutlined style={{ marginRight: 6, color: '#94A3B8' }} />
                      {t('summary.phone', { ns: 'profile' })}: <strong style={{ color: '#111827' }}>{userData?.phone}</strong>
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 8, fontSize: 12, color: '#94A3B8', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <span>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    {t('summary.createdAt', { ns: 'profile' })}: {userData?.createdAt ? formatDateTime(userData.createdAt) : '—'}
                  </span>
                  <span>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    {t('summary.lastLogin', { ns: 'profile' })}: {userData?.lastLoginAt ? formatDateTime(userData.lastLoginAt) : t('summary.justNow', { ns: 'profile' })}
                  </span>
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <Button
                  icon={<UploadOutlined />}
                  onClick={() => fileInputRef.current?.click()}
                  style={{ borderRadius: 8, borderColor: '#CBD5E1', color: '#111827' }}
                >
                  {t('summary.changeAvatar', { ns: 'profile' })}
                </Button>
                {avatarPreview && avatarPreview !== userData?.avatar && (
                  <Button
                    type="link"
                    danger
                    onClick={() => setAvatarPreview(userData?.avatar || null)}
                    style={{ display: 'block', fontSize: 12, marginTop: 4, padding: 0 }}
                  >
                    {t('summary.restoreOldAvatar', { ns: 'profile' })}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Tab Navigation Card */}
          <Card
            style={{
              borderRadius: 12,
              border: '1px solid #E5E7EB',
              background: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            }}
            styles={{ body: { padding: '8px 24px 24px' } }}
          >
            <Tabs
              activeKey={activeTab}
              onChange={handleTabChange}
              items={[
                {
                  key: 'profile',
                  label: (
                    <span style={{ fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <UserOutlined />
                      {t('tabs.profile', { ns: 'profile' })}
                    </span>
                  ),
                  children: (
                    <div style={{ maxWidth: 680, paddingTop: 16 }}>
                      <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 20 }}>
                        {t('info.intro', { ns: 'profile' })}
                      </Paragraph>

                      <Form
                        form={profileForm}
                        layout="vertical"
                        onFinish={handleSaveProfile}
                        requiredMark={false}
                      >
                        <Row gutter={16}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="fullName"
                              label={<span style={{ fontWeight: 600, color: '#111827' }}>{t('info.fullName', { ns: 'profile' })}</span>}
                              rules={[{ max: 255, message: 'Max 255 characters' }]}
                              extra={t('info.fullNameExtra', { ns: 'profile' })}
                            >
                              <Input
                                placeholder={t('info.fullNamePlaceholder', { ns: 'profile' })}
                                style={{ borderRadius: 8, height: 40 }}
                              />
                            </Form.Item>
                          </Col>

                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="phone"
                              label={<span style={{ fontWeight: 600, color: '#111827' }}>{t('info.phone', { ns: 'profile' })}</span>}
                              rules={[{ max: 50, message: 'Max 50 characters' }]}
                              extra={t('info.phoneExtra', { ns: 'profile' })}
                            >
                              <Input
                                placeholder={t('info.phonePlaceholder', { ns: 'profile' })}
                                style={{ borderRadius: 8, height: 40 }}
                              />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Divider style={{ margin: '12px 0 20px', borderColor: '#F1F5F9' }} />

                        <Row gutter={16}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="username"
                              label={
                                <span style={{ fontWeight: 600, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <LockOutlined style={{ fontSize: 12 }} />
                                  {t('info.username', { ns: 'profile' })}
                                </span>
                              }
                              extra={t('info.usernameExtra', { ns: 'profile' })}
                            >
                              <Input
                                disabled
                                style={{
                                  borderRadius: 8,
                                  height: 40,
                                  background: '#F8FAFC',
                                  color: '#64748B',
                                  cursor: 'not-allowed',
                                }}
                              />
                            </Form.Item>
                          </Col>

                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="email"
                              label={
                                <span style={{ fontWeight: 600, color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <LockOutlined style={{ fontSize: 12 }} />
                                  {t('info.email', { ns: 'profile' })}
                                </span>
                              }
                              extra={t('info.emailExtra', { ns: 'profile' })}
                            >
                              <Input
                                disabled
                                style={{
                                  borderRadius: 8,
                                  height: 40,
                                  background: '#F8FAFC',
                                  color: '#64748B',
                                  cursor: 'not-allowed',
                                }}
                              />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Alert
                          type="info"
                          showIcon
                          message={t('info.policyTitle', { ns: 'profile' })}
                          description={t('info.policyDesc', { ns: 'profile' })}
                          style={{ marginBottom: 24, borderRadius: 8, background: '#F8FAFC', borderColor: '#E2E8F0' }}
                        />

                        <Space size={12}>
                          <Button
                            type="primary"
                            htmlType="submit"
                            icon={<CheckOutlined />}
                            loading={savingProfile}
                            style={{
                              borderRadius: 8,
                              height: 40,
                              background: '#2563EB',
                              fontWeight: 500,
                              paddingLeft: 20,
                              paddingRight: 20,
                            }}
                          >
                            {t('info.save', { ns: 'profile' })}
                          </Button>
                          <Button
                            onClick={handleResetProfile}
                            disabled={savingProfile}
                            style={{ borderRadius: 8, height: 40 }}
                          >
                            {t('info.cancel', { ns: 'profile' })}
                          </Button>
                        </Space>
                      </Form>
                    </div>
                  ),
                },
                {
                  key: 'settings',
                  label: (
                    <span style={{ fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <SettingOutlined />
                      {t('tabs.settings', { ns: 'profile' })}
                    </span>
                  ),
                  children: (
                    <div style={{ maxWidth: 680, paddingTop: 16 }}>
                      <Title level={5} style={{ color: '#111827', fontWeight: 600, marginBottom: 4 }}>
                        {t('settings.displayTitle', { ns: 'profile' })}
                      </Title>
                      <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 20 }}>
                        {t('settings.displayDesc', { ns: 'profile' })}
                      </Paragraph>

                      <div style={{ background: '#F8FAFC', padding: 20, borderRadius: 10, border: '1px solid #E2E8F0', marginBottom: 24 }}>
                        <Row gutter={[16, 16]} align="middle">
                          <Col xs={24} sm={12}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <GlobalOutlined style={{ fontSize: 20, color: '#2563EB' }} />
                              <div>
                                <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{t('settings.language', { ns: 'profile' })}</div>
                                <div style={{ fontSize: 12, color: '#64748B' }}>{t('settings.languageDesc', { ns: 'profile' })}</div>
                              </div>
                            </div>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Select
                              value={selectedLanguage}
                              onChange={(val) => setSelectedLanguage(val as SupportedLocale)}
                              style={{ width: '100%', height: 38 }}
                              options={[
                                { value: 'vi', label: '🇻🇳 Tiếng Việt (Vietnamese)' },
                                { value: 'en', label: '🇬🇧 English (International)' },
                              ]}
                            />
                          </Col>
                        </Row>

                        <Divider style={{ margin: '16px 0', borderColor: '#E2E8F0' }} />

                        <Row gutter={[16, 16]} align="middle">
                          <Col xs={24} sm={12}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <ClockCircleOutlined style={{ fontSize: 20, color: '#2563EB' }} />
                              <div>
                                <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{t('settings.timezone', { ns: 'profile' })}</div>
                                <div style={{ fontSize: 12, color: '#64748B' }}>{t('settings.timezoneDesc', { ns: 'profile' })}</div>
                              </div>
                            </div>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Select
                              value={timezone}
                              onChange={setTimezone}
                              style={{ width: '100%', height: 38 }}
                              options={[
                                { value: 'Asia/Ho_Chi_Minh', label: 'Asia/Ho_Chi_Minh (UTC+07:00)' },
                                { value: 'UTC', label: 'UTC (GMT+00:00)' },
                              ]}
                            />
                          </Col>
                        </Row>
                      </div>

                      <Title level={5} style={{ color: '#111827', fontWeight: 600, marginBottom: 4 }}>
                        {t('settings.notifTitle', { ns: 'profile' })}
                      </Title>
                      <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 16 }}>
                        {t('settings.notifDesc', { ns: 'profile' })}
                      </Paragraph>

                      <div style={{ border: '1px solid #E5E7EB', borderRadius: 10, padding: '16px 20px', marginBottom: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{t('settings.notifSecurity', { ns: 'profile' })}</div>
                            <div style={{ fontSize: 12, color: '#64748B' }}>{t('settings.notifSecurityDesc', { ns: 'profile' })}</div>
                          </div>
                          <Switch checked={notifSecurity} onChange={setNotifSecurity} />
                        </div>

                        <Divider style={{ margin: '12px 0', borderColor: '#F1F5F9' }} />

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{t('settings.notifShares', { ns: 'profile' })}</div>
                            <div style={{ fontSize: 12, color: '#64748B' }}>{t('settings.notifSharesDesc', { ns: 'profile' })}</div>
                          </div>
                          <Switch checked={notifShares} onChange={setNotifShares} />
                        </div>

                        <Divider style={{ margin: '12px 0', borderColor: '#F1F5F9' }} />

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{t('settings.notifDealers', { ns: 'profile' })}</div>
                            <div style={{ fontSize: 12, color: '#64748B' }}>{t('settings.notifDealersDesc', { ns: 'profile' })}</div>
                          </div>
                          <Switch checked={notifDealers} onChange={setNotifDealers} />
                        </div>
                      </div>

                      <Button
                        type="primary"
                        icon={<CheckOutlined />}
                        loading={savingSettings}
                        onClick={handleSaveSettings}
                        style={{
                          borderRadius: 8,
                          height: 40,
                          background: '#2563EB',
                          fontWeight: 500,
                          paddingLeft: 20,
                          paddingRight: 20,
                        }}
                      >
                        {t('settings.save', { ns: 'profile' })}
                      </Button>
                    </div>
                  ),
                },
                {
                  key: 'security',
                  label: (
                    <span style={{ fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <SafetyCertificateOutlined />
                      {t('tabs.security', { ns: 'profile' })}
                    </span>
                  ),
                  children: (
                    <div style={{ maxWidth: 680, paddingTop: 16 }}>
                      {/* Section 1: Change Password */}
                      <div style={{ marginBottom: 32 }}>
                        <Title level={5} style={{ color: '#111827', fontWeight: 600, marginBottom: 4 }}>
                          {t('security.changePasswordTitle', { ns: 'profile' })}
                        </Title>
                        <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 16 }}>
                          {t('security.changePasswordDesc', { ns: 'profile' })}
                        </Paragraph>

                        <Form
                          form={passwordForm}
                          layout="vertical"
                          onFinish={handleChangePassword}
                        >
                          <Form.Item
                            name="currentPassword"
                            label={<span style={{ fontWeight: 600, color: '#111827' }}>{t('security.currentPassword', { ns: 'profile' })}</span>}
                            rules={[{ required: true, message: t('messages.currentPasswordRequired', { ns: 'profile' }) }]}
                          >
                            <Input.Password
                              prefix={<LockOutlined style={{ color: '#94A3B8' }} />}
                              placeholder={t('security.currentPasswordPlaceholder', { ns: 'profile' })}
                              style={{ borderRadius: 8, height: 40 }}
                            />
                          </Form.Item>

                          <Row gutter={16}>
                            <Col xs={24} sm={12}>
                              <Form.Item
                                name="newPassword"
                                label={<span style={{ fontWeight: 600, color: '#111827' }}>{t('security.newPassword', { ns: 'profile' })}</span>}
                                rules={[
                                  { required: true, message: t('messages.newPasswordRequired', { ns: 'profile' }) },
                                  { min: 8, message: t('messages.newPasswordMin', { ns: 'profile' }) },
                                  {
                                    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/,
                                    message: t('messages.newPasswordPattern', { ns: 'profile' }),
                                  },
                                ]}
                              >
                                <Input.Password
                                  prefix={<KeyOutlined style={{ color: '#94A3B8' }} />}
                                  placeholder={t('security.newPasswordPlaceholder', { ns: 'profile' })}
                                  style={{ borderRadius: 8, height: 40 }}
                                />
                              </Form.Item>
                            </Col>

                            <Col xs={24} sm={12}>
                              <Form.Item
                                name="confirmPassword"
                                label={<span style={{ fontWeight: 600, color: '#111827' }}>{t('security.confirmPassword', { ns: 'profile' })}</span>}
                                dependencies={['newPassword']}
                                rules={[
                                  { required: true, message: t('messages.confirmPasswordRequired', { ns: 'profile' }) },
                                  ({ getFieldValue }) => ({
                                    validator(_, value) {
                                      if (!value || getFieldValue('newPassword') === value) {
                                        return Promise.resolve()
                                      }
                                      return Promise.reject(new Error(t('messages.passwordMismatch', { ns: 'profile' })))
                                    },
                                  }),
                                ]}
                              >
                                <Input.Password
                                  prefix={<KeyOutlined style={{ color: '#94A3B8' }} />}
                                  placeholder={t('security.confirmPasswordPlaceholder', { ns: 'profile' })}
                                  style={{ borderRadius: 8, height: 40 }}
                                />
                              </Form.Item>
                            </Col>
                          </Row>

                          <Button
                            type="primary"
                            htmlType="submit"
                            loading={changingPassword}
                            style={{
                              borderRadius: 8,
                              height: 40,
                              background: '#2563EB',
                              fontWeight: 500,
                              paddingLeft: 20,
                              paddingRight: 20,
                            }}
                          >
                            {t('security.updatePassword', { ns: 'profile' })}
                          </Button>
                        </Form>
                      </div>

                      <Divider style={{ margin: '28px 0', borderColor: '#E5E7EB' }} />

                      {/* Section 2: Two-Factor Authentication (2FA) */}
                      <div style={{ marginBottom: 32 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Title level={5} style={{ color: '#111827', fontWeight: 600, margin: 0 }}>
                            {t('security.twoFactorTitle', { ns: 'profile' })}
                          </Title>
                          <Tag color="warning" style={{ borderRadius: 6, fontWeight: 600 }}>
                            {t('security.twoFactorNotConfigured', { ns: 'profile' })}
                          </Tag>
                        </div>
                        <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 16 }}>
                          {t('security.twoFactorDesc', { ns: 'profile' })}
                        </Paragraph>

                        <div style={{ background: '#F8FAFC', padding: 18, borderRadius: 10, border: '1px solid #E2E8F0' }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                            <SafetyCertificateOutlined style={{ fontSize: 24, color: '#D97706', marginTop: 2 }} />
                            <div>
                              <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>
                                {t('security.ssoPolicyTitle', { ns: 'profile' })}
                              </div>
                              <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4, lineHeight: 1.5 }}>
                                {t('security.ssoPolicyDesc', { ns: 'profile' })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <Divider style={{ margin: '28px 0', borderColor: '#E5E7EB' }} />

                      {/* Section 3: Sessions & Active Devices */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <Title level={5} style={{ color: '#111827', fontWeight: 600, margin: 0 }}>
                            {t('security.sessionsTitle', { ns: 'profile' })}
                          </Title>
                          <Button
                            type="link"
                            onClick={() => navigate('/sessions')}
                            style={{ padding: 0, color: '#2563EB', fontSize: 13 }}
                          >
                            {t('security.viewAllSessions', { ns: 'profile' })}
                          </Button>
                        </div>
                        <Paragraph style={{ color: '#64748B', fontSize: 13, marginBottom: 16 }}>
                          {t('security.sessionsDesc', { ns: 'profile' })}
                        </Paragraph>

                        <div style={{ border: '1px solid #E5E7EB', borderRadius: 10, padding: 16 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div
                                style={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 8,
                                  background: '#EFF6FF',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#2563EB',
                                  fontSize: 18,
                                }}
                              >
                                <DesktopOutlined />
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>
                                  {t('security.currentSession', { ns: 'profile' })}
                                </div>
                                <div style={{ fontSize: 12, color: '#64748B' }}>
                                  IP: 127.0.0.1 · {t('security.activeNow', { ns: 'profile' })}
                                </div>
                              </div>
                            </div>
                            <Tag color="success" style={{ borderRadius: 6, fontWeight: 500 }}>
                              {t('security.currentDevice', { ns: 'profile' })}
                            </Tag>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  )
}
