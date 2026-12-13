import { z } from 'zod'
import {
  diffCalendarDays,
  getBusinessTodayString,
  isNotPastDate,
} from '@/utils/dateRules'
import { PASSWORD_REGEX, trimPassword } from '@/utils/passwordRules'
import { createUsernameZodSchema } from '@/utils/usernameRules'

export interface UserSchemaOptions {
  isAdmin?: boolean
  isCustomDuration?: boolean
  businessTodayStr?: string
}

type TranslateFn = (key: string, options?: any) => string

export const getCreateUserSchema = (t: TranslateFn, options?: UserSchemaOptions) =>
  z
    .object({
      username: createUsernameZodSchema(t, false),
      email: z
        .string()
        .email(t('modal.validation.emailInvalid', { defaultValue: 'Vui lòng nhập địa chỉ email hợp lệ' }))
        .max(255, t('modal.validation.emailMax', { defaultValue: 'Tối đa 255 ký tự' })),
      fullName: z
        .string()
        .max(255, t('modal.validation.fullNameMax', { defaultValue: 'Tối đa 255 ký tự' }))
        .nullable()
        .optional()
        .or(z.literal('')),
      phone: z
        .string()
        .max(50, t('modal.validation.phoneMax', { defaultValue: 'Tối đa 50 ký tự' }))
        .nullable()
        .optional()
        .or(z.literal('')),
      password: z
        .string()
        .transform(trimPassword)
        .refine(val => val.length >= 8, {
          message: t('modal.validation.passwordMin', { defaultValue: 'Mật khẩu phải có ít nhất 8 ký tự' }),
        })
        .refine(val => PASSWORD_REGEX.test(val), {
          message: t('modal.validation.passwordComplexity', {
            defaultValue: 'Mật khẩu phải chứa chữ hoa, chữ thường, số và ký tự đặc biệt',
          }),
        }),
      role: z.enum(['ADMIN', 'AGENT', 'USER'] as const),
      dealerId: z.number().nullable().optional(),
      enabled: z.boolean(),
      allocatedDays: z
        .number()
        .int()
        .min(1, t('modal.validation.allocatedDaysMin', { defaultValue: 'Số ngày phân bổ phải lớn hơn 0' }))
        .nullable()
        .optional(),
      expirationDate: z
        .string()
        .nullable()
        .optional()
        .refine(val => isNotPastDate(val), {
          message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
        }),
      partCategoryIds: z.array(z.number()),
    })
    .superRefine((data, ctx) => {
      if (options?.isAdmin && data.role !== 'ADMIN') {
        if (data.dealerId === null || data.dealerId === undefined || data.dealerId <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['dealerId'],
            message: t('modal.validation.dealerRequired', {
              defaultValue: 'Vui lòng chọn Đại lý & Chi nhánh trực thuộc.',
            }),
          })
        }
      }

      if (options?.isAdmin && data.role === 'USER' && options?.isCustomDuration) {
        if (!data.expirationDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.customExpirationRequired', {
              defaultValue: 'Vui lòng chọn ngày hết hạn trực tiếp khi chọn chế độ Tùy chỉnh.',
            }),
          })
          return
        }
        const todayStr = options.businessTodayStr || getBusinessTodayString()
        const diff = diffCalendarDays(todayStr, data.expirationDate)
        if (diff === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.invalidDate', { defaultValue: 'Ngày hết hạn không hợp lệ.' }),
          })
        } else if (diff < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
          })
        } else if (diff === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.customExpirationAfterToday', {
              defaultValue: 'Ngày hết hạn trực tiếp phải sau ngày bắt đầu hiệu lực ít nhất 1 ngày.',
            }),
          })
        }
      }
    })

export const getEditUserSchema = (
  t: TranslateFn,
  initialExpirationDate?: string | null,
  options?: UserSchemaOptions
) =>
  z
    .object({
      username: createUsernameZodSchema(t, true),
      email: z
        .string()
        .email(t('modal.validation.emailInvalid', { defaultValue: 'Vui lòng nhập địa chỉ email hợp lệ' }))
        .max(255, t('modal.validation.emailMax', { defaultValue: 'Tối đa 255 ký tự' })),
      fullName: z
        .string()
        .max(255, t('modal.validation.fullNameMax', { defaultValue: 'Tối đa 255 ký tự' }))
        .nullable()
        .optional()
        .or(z.literal('')),
      phone: z
        .string()
        .max(50, t('modal.validation.phoneMax', { defaultValue: 'Tối đa 50 ký tự' }))
        .nullable()
        .optional()
        .or(z.literal('')),
      role: z.enum(['ADMIN', 'AGENT', 'USER'] as const),
      dealerId: z.number().nullable().optional(),
      enabled: z.boolean(),
      allocatedDays: z
        .number()
        .int()
        .min(1, t('modal.validation.allocatedDaysMin', { defaultValue: 'Số ngày phân bổ phải lớn hơn 0' }))
        .nullable()
        .optional(),
      expirationDate: z
        .string()
        .nullable()
        .optional()
        .refine(val => isNotPastDate(val, initialExpirationDate), {
          message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
        }),
      maxDevices: z
        .number()
        .int()
        .min(1, t('modal.validation.maxDevicesMin', { defaultValue: 'Tối thiểu 1 máy' }))
        .max(50, t('modal.validation.maxDevicesMax', { defaultValue: 'Tối đa 50 máy' }))
        .nullable()
        .optional(),
      partCategoryIds: z.array(z.number()),
    })
    .superRefine((data, ctx) => {
      if (options?.isAdmin && data.role === 'USER' && options?.isCustomDuration) {
        if (!data.expirationDate) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.customExpirationRequired', {
              defaultValue: 'Vui lòng chọn ngày hết hạn trực tiếp khi chọn chế độ Tùy chỉnh.',
            }),
          })
          return
        }
        if (initialExpirationDate && data.expirationDate === initialExpirationDate) {
          return
        }
        const todayStr = options.businessTodayStr || getBusinessTodayString()
        const diff = diffCalendarDays(todayStr, data.expirationDate)
        if (diff === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.invalidDate', { defaultValue: 'Ngày hết hạn không hợp lệ.' }),
          })
        } else if (diff < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
          })
        } else if (diff === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['expirationDate'],
            message: t('modal.validation.customExpirationAfterToday', {
              defaultValue: 'Ngày hết hạn trực tiếp phải sau ngày bắt đầu hiệu lực ít nhất 1 ngày.',
            }),
          })
        }
      }
    })
