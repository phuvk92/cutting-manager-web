import { axiosClient } from '@/services/api/axiosClient'
import { API_ENDPOINTS } from '@/constants/api'
import {
  AuthResponse,
  LoginRequest,
  ChangePasswordRequest,
  MessageResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  ValidateResetTokenRequest,
  ValidateResetTokenResponse,
  ConfirmResetPasswordRequest,
  ResetPasswordResponse,
} from '@/types/auth'
import { User, UpdateProfileRequest } from '@/types/user'

export const authService = {
  updateProfile: async (payload: UpdateProfileRequest): Promise<User> => {
    const response = await axiosClient.put<User>(API_ENDPOINTS.ME, payload)
    return response.data
  },
  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>(API_ENDPOINTS.LOGIN, payload)
    return response.data
  },

  refreshToken: async (refreshToken: string): Promise<AuthResponse> => {
    const response = await axiosClient.post<AuthResponse>(API_ENDPOINTS.REFRESH, { refreshToken })
    return response.data
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await axiosClient.get<User>(API_ENDPOINTS.ME)
    return response.data
  },

  changePassword: async (payload: ChangePasswordRequest): Promise<MessageResponse> => {
    const response = await axiosClient.post<MessageResponse>(API_ENDPOINTS.CHANGE_PASSWORD, payload)
    return response.data
  },

  forgotPassword: async (payload: ForgotPasswordRequest): Promise<ForgotPasswordResponse> => {
    const response = await axiosClient.post<ForgotPasswordResponse>(API_ENDPOINTS.FORGOT_PASSWORD, payload)
    return response.data
  },

  validateResetToken: async (payload: ValidateResetTokenRequest): Promise<ValidateResetTokenResponse> => {
    const response = await axiosClient.post<ValidateResetTokenResponse>(API_ENDPOINTS.RESET_PASSWORD_VALIDATE, payload)
    return response.data
  },

  resetPassword: async (payload: ConfirmResetPasswordRequest): Promise<ResetPasswordResponse> => {
    const response = await axiosClient.post<ResetPasswordResponse>(API_ENDPOINTS.RESET_PASSWORD, payload)
    return response.data
  },
}
