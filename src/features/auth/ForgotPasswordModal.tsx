import React, { useState, useEffect, useRef } from 'react'
import { Modal, Form, Input, Button, Alert } from 'antd'
import { MailOutlined, CheckCircleOutlined, ArrowLeftOutlined, SendOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { authService } from '@/services/auth/authService'
import { extractErrorMessage } from '@/utils/error'

interface ForgotPasswordModalProps {
  open: boolean
  onCancel: () => void
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({ open, onCancel }) => {
  const { t } = useTranslation(['auth', 'common'])
  const [form] = Form.useForm<{ email: string }>()
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setTimeout(() => {
        setCountdown(c => c - 1)
      }, 1000)
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [countdown])

  const handleClose = () => {
    form.resetFields()
    setErrorMessage(null)
    setSubmitted(false)
    setSubmittedEmail('')
    setCountdown(0)
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    onCancel()
  }

  const handleSubmit = async (values: { email: string }) => {
    if (countdown > 0 || loading) return
    const email = values.email.trim()

    try {
      setLoading(true)
      setErrorMessage(null)
      await authService.forgotPassword({ email })
      setSubmitted(true)
      setSubmittedEmail(email)
      setCountdown(60)
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        t('forgotPassword.validation.emailInvalid', { ns: 'auth' })
      )
      setErrorMessage(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = () => {
    if (countdown > 0 || !submittedEmail) return
    handleSubmit({ email: submittedEmail })
  }

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      destroyOnClose
      centered
      width={460}
      styles={{
        body: {
          padding: '12px 6px',
        },
      }}
    >
      {!submitted ? (
        <div>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                background: 'rgba(232, 89, 12, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                color: '#E8590C',
                fontSize: 24,
              }}
            >
              <MailOutlined />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', color: '#111827' }}>
              {t('forgotPassword.title', { ns: 'auth' })}
            </h2>
            <p style={{ fontSize: 13.5, color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
              {t('forgotPassword.subtitle', { ns: 'auth' })}
            </p>
          </div>

          {errorMessage && (
            <Alert
              type="error"
              showIcon
              message={errorMessage}
              style={{ marginBottom: 18, borderRadius: 8 }}
            />
          )}

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            requiredMark={false}
          >
            <Form.Item
              name="email"
              label={
                <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>
                  {t('forgotPassword.emailLabel', { ns: 'auth' })}
                </span>
              }
              rules={[
                {
                  required: true,
                  message: t('forgotPassword.validation.emailRequired', { ns: 'auth' }),
                },
                {
                  type: 'email',
                  message: t('forgotPassword.validation.emailInvalid', { ns: 'auth' }),
                },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined style={{ color: '#9CA3AF' }} />}
                placeholder={t('forgotPassword.emailPlaceholder', { ns: 'auth' })}
                autoFocus
                disabled={loading}
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={loading}
              icon={<SendOutlined />}
              style={{
                background: 'linear-gradient(135deg, #FF9A3D 0%, #E8590C 100%)',
                borderColor: '#E8590C',
                fontWeight: 600,
                borderRadius: 8,
                height: 44,
                marginTop: 8,
                boxShadow: '0 4px 12px rgba(232, 89, 12, 0.3)',
              }}
            >
              {loading
                ? t('forgotPassword.submitting', { ns: 'auth' })
                : t('forgotPassword.submit', { ns: 'auth' })}
            </Button>

            <Button
              type="text"
              block
              onClick={handleClose}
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
      ) : (
        /* Submitted View */
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: 'rgba(16, 185, 129, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 18px',
              color: '#10B981',
              fontSize: 32,
            }}
          >
            <CheckCircleOutlined />
          </div>

          <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px', color: '#111827' }}>
            {t('forgotPassword.successTitle', { ns: 'auth' })}
          </h2>

          <div
            style={{
              background: '#F9FAFB',
              border: '1px solid #E5E7EB',
              borderRadius: 10,
              padding: '16px',
              margin: '0 0 16px',
              fontSize: 13.5,
              lineHeight: 1.6,
              color: '#374151',
              textAlign: 'left',
            }}
          >
            {t('forgotPassword.successMessage', { ns: 'auth' })}
          </div>

          <p style={{ fontSize: 12.5, color: '#6B7280', margin: '0 0 24px', lineHeight: 1.5 }}>
            {t('forgotPassword.checkSpamNotice', { ns: 'auth' })}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Button
              type="default"
              size="large"
              block
              onClick={handleResend}
              disabled={countdown > 0 || loading}
              style={{ borderRadius: 8, height: 42, fontWeight: 500 }}
            >
              {countdown > 0
                ? t('forgotPassword.resend', { ns: 'auth', seconds: countdown })
                : t('forgotPassword.submit', { ns: 'auth' })}
            </Button>

            <Button
              type="primary"
              size="large"
              block
              onClick={handleClose}
              icon={<ArrowLeftOutlined />}
              style={{
                background: 'linear-gradient(135deg, #FF9A3D 0%, #E8590C 100%)',
                borderColor: '#E8590C',
                borderRadius: 8,
                height: 44,
                fontWeight: 600,
              }}
            >
              {t('forgotPassword.backToLogin', { ns: 'auth' })}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
