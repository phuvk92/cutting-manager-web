import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Alert, Spin, Progress } from 'antd'
import {
  LockOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ArrowLeftOutlined,
  EyeInvisibleOutlined,
  EyeTwoTone,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { authService } from '@/services/auth/authService'
import { trimPassword, PASSWORD_REGEX } from '@/utils/passwordRules'
import { extractErrorMessage } from '@/utils/error'

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { t } = useTranslation(['auth', 'common'])
  const [form] = Form.useForm()

  const token = searchParams.get('token')

  const [isValidating, setIsValidating] = useState(true)
  const [isTokenValid, setIsTokenValid] = useState(false)
  const [tokenErrorMessage, setTokenErrorMessage] = useState<string | null>(null)
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [passwordValue, setPasswordValue] = useState('')

  // 1. Validate token on mount
  useEffect(() => {
    let isMounted = true

    const validate = async () => {
      if (!token || !token.trim()) {
        if (isMounted) {
          setIsTokenValid(false)
          setTokenErrorMessage(
            t('resetPassword.tokenInvalidDesc', { ns: 'auth' })
          )
          setIsValidating(false)
        }
        return
      }

      try {
        setIsValidating(true)
        const res = await authService.validateResetToken({ token: token.trim() })
        if (isMounted) {
          if (res.valid) {
            setIsTokenValid(true)
            setMaskedEmail(res.maskedEmail || null)
          } else {
            setIsTokenValid(false)
            setTokenErrorMessage(
              res.message || t('resetPassword.tokenInvalidDesc', { ns: 'auth' })
            )
          }
        }
      } catch (err) {
        if (isMounted) {
          setIsTokenValid(false)
          setTokenErrorMessage(
            extractErrorMessage(
              err,
              t('resetPassword.tokenInvalidDesc', { ns: 'auth' })
            )
          )
        }
      } finally {
        if (isMounted) {
          setIsValidating(false)
        }
      }
    }

    validate()

    return () => {
      isMounted = false
    }
  }, [token, t])

  // 2. Password complexity checks
  const criteria = useMemo(() => {
    const trimmed = trimPassword(passwordValue)
    return {
      length: trimmed.length >= 8,
      uppercase: /[A-Z]/.test(trimmed),
      lowercase: /[a-z]/.test(trimmed),
      number: /[0-9]/.test(trimmed),
      special: /[@$!%*?&#^()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmed),
    }
  }, [passwordValue])

  const strengthScore = useMemo(() => {
    const passed = Object.values(criteria).filter(Boolean).length
    if (passed <= 2) return { percent: 25, label: t('resetPassword.strength.weak', { ns: 'auth' }), color: '#EF4444' }
    if (passed <= 4) return { percent: 65, label: t('resetPassword.strength.medium', { ns: 'auth' }), color: '#F59E0B' }
    return { percent: 100, label: t('resetPassword.strength.strong', { ns: 'auth' }), color: '#10B981' }
  }, [criteria, t])

  // 3. Submit new password
  const handleSubmit = async (values: { newPassword: string; confirmPassword: string }) => {
    if (!token) return

    const newPass = trimPassword(values.newPassword)
    const confirmPass = trimPassword(values.confirmPassword)

    if (newPass !== confirmPass) {
      setSubmitError(t('resetPassword.validation.mismatch', { ns: 'auth' }))
      return
    }

    if (!PASSWORD_REGEX.test(newPass)) {
      setSubmitError(t('resetPassword.validation.complexity', { ns: 'auth' }))
      return
    }

    try {
      setIsSubmitting(true)
      setSubmitError(null)
      await authService.resetPassword({
        token: token.trim(),
        newPassword: newPass,
        confirmPassword: confirmPass,
      })
      setIsSuccess(true)
    } catch (err) {
      setSubmitError(
        extractErrorMessage(
          err,
          t('resetPassword.validation.complexity', { ns: 'auth' })
        )
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        position: 'relative',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      {/* Background ambient lighting */}
      <div
        style={{
          position: 'absolute',
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(232, 89, 12, 0.15) 0%, transparent 70%)',
          top: '20%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          borderRadius: 20,
          padding: '36px 32px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Brand Logo Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img
            src="/pcut-logo.png"
            alt="PCUT"
            style={{ height: 42, objectFit: 'contain', marginBottom: 12 }}
          />
        </div>

        {/* State A: Validating token */}
        {isValidating && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Spin size="large" />
            <p style={{ marginTop: 20, color: '#4B5563', fontSize: 14 }}>
              {t('resetPassword.validatingToken', { ns: 'auth' })}
            </p>
          </div>
        )}

        {/* State B: Invalid / Expired Token */}
        {!isValidating && !isTokenValid && (
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                color: '#EF4444',
                fontSize: 32,
              }}
            >
              <CloseCircleOutlined />
            </div>

            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', color: '#111827' }}>
              {t('resetPassword.tokenInvalidTitle', { ns: 'auth' })}
            </h2>

            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FEE2E2',
                borderRadius: 10,
                padding: '14px 16px',
                color: '#991B1B',
                fontSize: 13.5,
                lineHeight: 1.5,
                margin: '16px 0 24px',
              }}
            >
              {tokenErrorMessage || t('resetPassword.tokenInvalidDesc', { ns: 'auth' })}
            </div>

            <Button
              type="primary"
              size="large"
              block
              onClick={() => navigate('/login')}
              icon={<ArrowLeftOutlined />}
              style={{
                background: 'linear-gradient(135deg, #FF9A3D 0%, #E8590C 100%)',
                borderColor: '#E8590C',
                borderRadius: 10,
                height: 44,
                fontWeight: 600,
              }}
            >
              {t('forgotPassword.backToLogin', { ns: 'auth' })}
            </Button>
          </div>
        )}

        {/* State C: Success view */}
        {!isValidating && isTokenValid && isSuccess && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
                color: '#10B981',
                fontSize: 36,
              }}
            >
              <CheckCircleOutlined />
            </div>

            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 10px', color: '#111827' }}>
              {t('resetPassword.successTitle', { ns: 'auth' })}
            </h2>

            <p style={{ fontSize: 14, color: '#4B5563', lineHeight: 1.6, margin: '0 0 24px' }}>
              {t('resetPassword.successMessage', { ns: 'auth' })}
            </p>

            <Button
              type="primary"
              size="large"
              block
              onClick={() => navigate('/login')}
              style={{
                background: 'linear-gradient(135deg, #FF9A3D 0%, #E8590C 100%)',
                borderColor: '#E8590C',
                borderRadius: 10,
                height: 46,
                fontWeight: 600,
                boxShadow: '0 4px 14px rgba(232, 89, 12, 0.35)',
              }}
            >
              {t('resetPassword.goToLogin', { ns: 'auth' })}
            </Button>
          </div>
        )}

        {/* State D: Password reset form */}
        {!isValidating && isTokenValid && !isSuccess && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 21, fontWeight: 700, margin: '0 0 6px', color: '#111827' }}>
                {t('resetPassword.title', { ns: 'auth' })}
              </h2>
              {maskedEmail && (
                <p style={{ fontSize: 13, color: '#6B7280', margin: 0 }}>
                  {t('resetPassword.subtitle', { ns: 'auth' })}:{' '}
                  <strong style={{ color: '#E8590C' }}>{maskedEmail}</strong>
                </p>
              )}
            </div>

            {submitError && (
              <Alert
                type="error"
                showIcon
                message={submitError}
                style={{ marginBottom: 18, borderRadius: 8 }}
              />
            )}

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              requiredMark={false}
            >
              {/* New Password */}
              <Form.Item
                name="newPassword"
                label={
                  <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>
                    {t('resetPassword.newPasswordLabel', { ns: 'auth' })}
                  </span>
                }
                rules={[
                  {
                    required: true,
                    message: t('resetPassword.validation.newRequired', { ns: 'auth' }),
                  },
                  {
                    pattern: PASSWORD_REGEX,
                    message: t('resetPassword.validation.complexity', { ns: 'auth' }),
                  },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined style={{ color: '#9CA3AF' }} />}
                  placeholder={t('resetPassword.newPasswordPlaceholder', { ns: 'auth' })}
                  iconRender={visible => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                  disabled={isSubmitting}
                  style={{ borderRadius: 8 }}
                  onChange={e => setPasswordValue(e.target.value)}
                />
              </Form.Item>

              {/* Password strength and requirements */}
              {passwordValue && (
                <div
                  style={{
                    background: '#F9FAFB',
                    border: '1px solid #E5E7EB',
                    borderRadius: 10,
                    padding: '12px 14px',
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: '#4B5563', fontWeight: 600 }}>
                      {t('resetPassword.strength.title', { ns: 'auth' })}:
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: strengthScore.color }}>
                      {strengthScore.label}
                    </span>
                  </div>
                  <Progress
                    percent={strengthScore.percent}
                    showInfo={false}
                    strokeColor={strengthScore.color}
                    size="small"
                    style={{ marginBottom: 10 }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 10px', fontSize: 11.5 }}>
                    <div style={{ color: criteria.length ? '#10B981' : '#9CA3AF' }}>
                      {criteria.length ? '✓' : '•'} {t('resetPassword.strength.length', { ns: 'auth' })}
                    </div>
                    <div style={{ color: criteria.uppercase ? '#10B981' : '#9CA3AF' }}>
                      {criteria.uppercase ? '✓' : '•'} {t('resetPassword.strength.uppercase', { ns: 'auth' })}
                    </div>
                    <div style={{ color: criteria.lowercase ? '#10B981' : '#9CA3AF' }}>
                      {criteria.lowercase ? '✓' : '•'} {t('resetPassword.strength.lowercase', { ns: 'auth' })}
                    </div>
                    <div style={{ color: criteria.number ? '#10B981' : '#9CA3AF' }}>
                      {criteria.number ? '✓' : '•'} {t('resetPassword.strength.number', { ns: 'auth' })}
                    </div>
                    <div style={{ color: criteria.special ? '#10B981' : '#9CA3AF', gridColumn: 'span 2' }}>
                      {criteria.special ? '✓' : '•'} {t('resetPassword.strength.special', { ns: 'auth' })}
                    </div>
                  </div>
                </div>
              )}

              {/* Confirm Password */}
              <Form.Item
                name="confirmPassword"
                label={
                  <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>
                    {t('resetPassword.confirmPasswordLabel', { ns: 'auth' })}
                  </span>
                }
                dependencies={['newPassword']}
                rules={[
                  {
                    required: true,
                    message: t('resetPassword.validation.confirmRequired', { ns: 'auth' }),
                  },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || trimPassword(getFieldValue('newPassword')) === trimPassword(value)) {
                        return Promise.resolve()
                      }
                      return Promise.reject(new Error(t('resetPassword.validation.mismatch', { ns: 'auth' })))
                    },
                  }),
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined style={{ color: '#9CA3AF' }} />}
                  placeholder={t('resetPassword.confirmPasswordPlaceholder', { ns: 'auth' })}
                  iconRender={visible => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
                  disabled={isSubmitting}
                  style={{ borderRadius: 8 }}
                />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={isSubmitting}
                icon={<SafetyCertificateOutlined />}
                style={{
                  background: 'linear-gradient(135deg, #FF9A3D 0%, #E8590C 100%)',
                  borderColor: '#E8590C',
                  fontWeight: 600,
                  borderRadius: 10,
                  height: 46,
                  marginTop: 8,
                  boxShadow: '0 4px 14px rgba(232, 89, 12, 0.35)',
                }}
              >
                {isSubmitting
                  ? t('resetPassword.submitting', { ns: 'auth' })
                  : t('resetPassword.submit', { ns: 'auth' })}
              </Button>

              <Button
                type="text"
                block
                onClick={() => navigate('/login')}
                icon={<ArrowLeftOutlined />}
                style={{
                  marginTop: 12,
                  color: '#6B7280',
                  fontWeight: 500,
                  height: 40,
                }}
              >
                {t('forgotPassword.backToLogin', { ns: 'auth' })}
              </Button>
            </Form>
          </div>
        )}
      </div>
    </div>
  )
}
