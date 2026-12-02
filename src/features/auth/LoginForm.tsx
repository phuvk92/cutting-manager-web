import { ForgotPasswordModal } from '@/features/auth/ForgotPasswordModal'
import React, { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/authStore'
import { useLocaleStore } from '@/stores/localeStore'
import axios from 'axios'
import { extractErrorMessage } from '@/utils/error'
import { ErrorResponse } from '@/types/common'
import { message } from 'antd'
import { trimPassword } from '@/utils/passwordRules'
import './LoginClient.css'

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập'),
  password: z.string().transform(trimPassword).refine(val => val.length > 0, {
    message: 'Vui lòng nhập mật khẩu',
  }),
})

type LoginFormData = z.infer<typeof loginSchema>

export const LoginForm: React.FC = () => {
  const navigate = useNavigate()
  const { t } = useTranslation(['auth', 'common'])
  const { login, isLoading } = useAuthStore()
  const { locale, setLocale } = useLocaleStore()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false)

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  const usernameVal = watch('username')

  const onSubmit = async (data: LoginFormData) => {
    setErrorMessage(null)
    try {
      await login({
        username: data.username.trim(),
        password: trimPassword(data.password),
      })
      message.success(t('messages.success', { ns: 'common' }))
      navigate('/dashboard')
    } catch (err) {
      const code = axios.isAxiosError<ErrorResponse>(err) ? err.response?.data?.code : undefined
      if (code === 'USER_ACCOUNT_EXPIRED') {
        setErrorMessage(t('login.checkCredentials', { ns: 'auth' }))
      } else if (code === 'USER_WEB_LOGIN_FORBIDDEN') {
        setErrorMessage(t('login.loginFailed', { ns: 'auth' }))
      } else if (code === 'AUTH_SERVICE_UNAVAILABLE') {
        setErrorMessage(t('messages.networkError', { ns: 'common' }))
      } else {
        setErrorMessage(
          extractErrorMessage(
            err,
            t('login.checkCredentials', { ns: 'auth' })
          )
        )
      }
    }
  }

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsForgotPasswordOpen(true)
  }

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FF9A3D" />
            <stop offset="1" stopColor="#E8590C" />
          </linearGradient>
        </defs>
      </svg>

      <main className="login-window">
        {/* ── Mảng hình ── */}
        <section className="hero">
          <div className="hero-layer hero-image"></div>
          <div className="hero-layer hero-tint"></div>
          <div className="hero-layer hero-shade"></div>
          <svg className="corner" style={{ left: 0, top: 0 }} width="190" height="170" viewBox="0 0 190 170" aria-hidden="true">
            <path className="mark" opacity=".95" d="M0,0 H112 L0,104 Z" />
            <path opacity=".45" d="M134,0 H150 L0,140 V125 Z" />
          </svg>
          <div className="hero-content">
            <div>
              <img className="hero-logo" src="/pcut-logo.png" alt="PCUT" />
              <div className="eyebrow">PROFESSIONAL PPF CUTTING SOFTWARE</div>
            </div>
            <div className="hero-main">
              <h2 className="headline">
                Cắt phim PPF<br />
                <em>chuyên nghiệp</em><br />
                cho xưởng dán xe
              </h2>
              <p className="subtext">Thiết kế thông minh  –  Cắt chính xác  –  Tối ưu hiệu suất</p>
              <div className="features">
                <div className="feature">
                  <span className="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <path d="M4,6 C4,4.3 7.6,3 12,3 C16.4,3 20,4.3 20,6 C20,7.7 16.4,9 12,9 C7.6,9 4,7.7 4,6 Z M4,6 V18 C4,19.7 7.6,21 12,21 C16.4,21 20,19.7 20,18 V6 M4,12 C4,13.7 7.6,15 12,15 C16.4,15 20,13.7 20,12" />
                    </svg>
                  </span>
                  <div className="feature-label">Thư viện mẫu lớn</div>
                </div>
                <i className="feature-sep"></i>
                <div className="feature">
                  <span className="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <path d="M5,12 A7,7 0 1 0 19,12 A7,7 0 1 0 5,12 Z M12,2 V7 M12,17 V22 M2,12 H7 M17,12 H22 M10.6,12 A1.4,1.4 0 1 0 13.4,12 A1.4,1.4 0 1 0 10.6,12 Z" />
                    </svg>
                  </span>
                  <div className="feature-label">Độ chính xác cao</div>
                </div>
                <i className="feature-sep"></i>
                <div className="feature">
                  <span className="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <path d="M13,2.5 L5,13.5 H11.5 L10.5,21.5 L19,10 H12.5 Z" />
                    </svg>
                  </span>
                  <div className="feature-label">Kết nối máy cắt trực tiếp</div>
                </div>
                <i className="feature-sep"></i>
                <div className="feature">
                  <span className="feature-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24">
                      <path d="M7.5,18 H6.5 A4.5,4.5 0 0 1 6,9.03 A6,6 0 0 1 17.6,8 A4.5,4.5 0 0 1 17.5,18 H16.5 M12,12 V20.5 M9,15 L12,12 L15,15" />
                    </svg>
                  </span>
                  <div className="feature-label">Cập nhật thường xuyên</div>
                </div>
              </div>
            </div>
            <div>
              <img className="family" src="/pcut-family.svg" alt="PCUT, PSKIN, PWRAP, PFILM" />
              <div className="tagline">MORE PRECISION  ·  BETTER RESULTS</div>
            </div>
          </div>
        </section>

        {/* ── Cột đăng nhập ── */}
        <section className="side">
          <svg className="corner" style={{ right: 0, bottom: 0 }} width="230" height="270" viewBox="0 0 230 270" aria-hidden="true">
            <path className="mark" opacity=".9" d="M230,70 V270 H40 Z" />
            <path opacity=".35" d="M230,22 V38 L26,270 H8 Z" />
          </svg>

          {/* Ngôn ngữ */}
          <div className="language">
            <select
              aria-label="Ngôn ngữ"
              value={locale}
              onChange={e => setLocale(e.target.value as 'vi' | 'en')}
            >
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
            <svg className="globe" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3,12 A9,9 0 1 0 21,12 A9,9 0 1 0 3,12 Z M3,12 H21 M12,3 C9.5,5.6 8.4,8.6 8.4,12 C8.4,15.4 9.5,18.4 12,21 C14.5,18.4 15.6,15.4 15.6,12 C15.6,8.6 14.5,5.6 12,3 Z" />
            </svg>
            <svg className="chevron" width="12" height="6" viewBox="0 0 12 6" aria-hidden="true">
              <path d="M0.5,0.5 L6,5.5 L11.5,0.5" />
            </svg>
          </div>

          <div className="scroll">
            <div className="card">
              <img className="card-logo" src="/pcut-logo.png" alt="PCUT" />
              <h1>Đăng nhập</h1>
              <p className="subtitle">Vui lòng đăng nhập để tiếp tục sử dụng phần mềm PCUT.</p>

              {errorMessage && (
                <div
                  style={{
                    marginTop: 16,
                    padding: '10px 14px',
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: 8,
                    color: '#FCA5A5',
                    fontSize: 12.5,
                    lineHeight: 1.4,
                  }}
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)}>
                {/* Tên đăng nhập */}
                <div>
                  <label className="field">
                    <svg className="field-icon" width="20" height="20" viewBox="0 0 24 24">
                      <path d="M8.5,8 A3.5,3.5 0 1 1 15.5,8 A3.5,3.5 0 1 1 8.5,8 Z" />
                      <path d="M5,20 C5,16.4 8.1,14.5 12,14.5 C15.9,14.5 19,16.4 19,20" />
                    </svg>
                    <Controller
                      name="username"
                      control={control}
                      render={({ field }) => (
                        <input
                          {...field}
                          id="user"
                          placeholder="Tên đăng nhập"
                          aria-label="Tên đăng nhập"
                          autoComplete="off"
                          autoFocus
                        />
                      )}
                    />
                    {usernameVal && (
                      <button
                        id="clear"
                        className="icon-btn"
                        type="button"
                        title="Xoá tên đăng nhập"
                        aria-label="Xoá tên đăng nhập"
                        onClick={() => setValue('username', '')}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24">
                          <path style={{ strokeWidth: 1.8 }} d="M6,6 L18,18 M18,6 L6,18" />
                        </svg>
                      </button>
                    )}
                  </label>
                  {errors.username && (
                    <span style={{ color: '#EF4444', fontSize: 11, display: 'block', marginTop: 4, marginLeft: 2 }}>
                      {errors.username.message}
                    </span>
                  )}
                </div>

                {/* Mật khẩu */}
                <div>
                  <label className="field">
                    <svg className="field-icon" width="20" height="20" viewBox="0 0 24 24">
                      <path d="M7,10.5 H17 A2,2 0 0 1 19,12.5 V18 A2,2 0 0 1 17,20 H7 A2,2 0 0 1 5,18 V12.5 A2,2 0 0 1 7,10.5 Z" />
                      <path d="M8.5,10.5 V7.8 A3.5,3.5 0 0 1 15.5,7.8 V10.5" />
                    </svg>
                    <Controller
                      name="password"
                      control={control}
                      render={({ field }) => (
                        <input
                          {...field}
                          id="pass"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Mật khẩu"
                          aria-label="Mật khẩu"
                          autoComplete="off"
                        />
                      )}
                    />
                    <button
                      id="reveal"
                      className="icon-btn"
                      type="button"
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onClick={() => setShowPassword(p => !p)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24">
                        <path d="M2,12 C4.5,7 8,4.5 12,4.5 C16,4.5 19.5,7 22,12 C19.5,17 16,19.5 12,19.5 C8,19.5 4.5,17 2,12 Z M9,12 A3,3 0 1 0 15,12 A3,3 0 1 0 9,12 Z" />
                        {!showPassword && <path id="slash" d="M4,4 L20,20" />}
                      </svg>
                    </button>
                  </label>
                  {errors.password && (
                    <span style={{ color: '#EF4444', fontSize: 11, display: 'block', marginTop: 4, marginLeft: 2 }}>
                      {errors.password.message}
                    </span>
                  )}
                </div>

                <div className="options">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                    />{' '}
                    Ghi nhớ đăng nhập
                  </label>
                  <a className="link" href="#" onClick={handleForgotPassword}>
                    Quên mật khẩu?
                  </a>
                </div>

                <button className="cta" type="submit" disabled={isLoading}>
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4,12 H19 M13,6 L19,12 L13,18" />
                  </svg>
                  {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
              </form>

              <div className="note">
                <span>Chưa có tài khoản? Liên hệ quản trị xưởng.</span>
              </div>
              <div className="meta">
                <span>PCUT v1.0.0</span>
                <small>© 2026 PCUT. All rights reserved.</small>
              </div>
            </div>
          </div>
        </section>
      </main>

      <ForgotPasswordModal
        open={isForgotPasswordOpen}
        onCancel={() => setIsForgotPasswordOpen(false)}
      />
    </>
  )
}
