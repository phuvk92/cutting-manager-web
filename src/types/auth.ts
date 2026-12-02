export type Role = 'ADMIN' | 'AGENT' | 'USER'

export interface UserSummary {
  id: number
  username: string
  email: string
  fullName?: string
  avatar?: string
  role: Role
  dealerId?: number
  dealerName?: string
  dealerCode?: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: UserSummary
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
  confirmPassword?: string
}

export interface MessageResponse {
  message: string
}


export interface ForgotPasswordRequest {
  email: string
}

export interface ForgotPasswordResponse {
  success: boolean
  message: string
}

export interface ValidateResetTokenRequest {
  token: string
}

export interface ValidateResetTokenResponse {
  valid: boolean
  message: string
  maskedEmail?: string
}

export interface ConfirmResetPasswordRequest {
  token: string
  newPassword: string
  confirmPassword: string
}

export interface ResetPasswordResponse {
  success: boolean
  message: string
}
