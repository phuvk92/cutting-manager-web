import React, { useEffect, useState, useMemo } from 'react'
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Switch,
  Alert,
  Button,
  message,
  DatePicker,
  Radio,
  Card,
  Checkbox,
  Spin,
} from 'antd'
import {
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  AppstoreOutlined,
  SearchOutlined,
  KeyOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { User, CreateUserRequest, UpdateUserRequest } from '@/types/user'
import { Role } from '@/types/auth'
import { Dealer, DealerPackageResponse } from '@/types/dealer'
import { PartLibraryCategory } from '@/types/partLibraryCategory'
import { partLibraryCategoryService } from '@/services/admin/partLibraryCategoryService'
import { userService } from '@/services/users/userService'
import { dealerService } from '@/services/dealers/dealerService'
import { useAuthStore } from '@/stores/authStore'
import { useTranslation } from 'react-i18next'
import { extractApiError } from '@/utils/error'
import {
  disablePastDates,
  disableDatesOnOrBeforeToday,
  isNotPastDate,
  getBusinessTodayString,
  diffCalendarDays,
  formatIsoDateVN,
} from '@/utils/dateRules'
import { calculateUserDurationSummary } from '@/utils/userDuration'
import { trimPassword, PASSWORD_REGEX } from '@/utils/passwordRules'
import { createUsernameZodSchema } from '@/utils/usernameRules'
import { UserDevicesPanel } from './UserDevicesPanel'


const DURATION_PRESET_CONFIG = [
  { key: 'preset_1m', days: 30 },
  { key: 'preset_3m', days: 90 },
  { key: 'preset_6m', days: 180 },
  { key: 'preset_12m', days: 360 },
  { key: 'preset_18m', days: 540 },
  { key: 'preset_24m', days: 720 },
  { key: 'preset_custom', days: -1 },
]

const getCreateSchema = (
  t: (key: string, options?: any) => string,
  options?: { isAdmin?: boolean; isCustomDuration?: boolean; businessTodayStr?: string }
) => z.object({
  username: createUsernameZodSchema(t, false),
  email: z
    .string()
    .email(t('modal.validation.emailInvalid', { defaultValue: 'Vui lòng nhập địa chỉ email hợp lệ' }))
    .max(255, t('modal.validation.emailMax', { defaultValue: 'Tối đa 255 ký tự' })),
  fullName: z.string().max(255, t('modal.validation.fullNameMax', { defaultValue: 'Tối đa 255 ký tự' })).nullable().optional().or(z.literal('')),
  phone: z.string().max(50, t('modal.validation.phoneMax', { defaultValue: 'Tối đa 50 ký tự' })).nullable().optional().or(z.literal('')),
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
  allocatedDays: z.number().int().min(1, t('modal.validation.allocatedDaysMin', { defaultValue: 'Số ngày phân bổ phải lớn hơn 0' })).nullable().optional(),
  expirationDate: z
    .string()
    .nullable()
    .optional()
    .refine(
      (val) => isNotPastDate(val),
      {
        message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
      }
    ),
  partCategoryIds: z.array(z.number()),
}).superRefine((data, ctx) => {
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

const getEditSchema = (
  t: (key: string, options?: any) => string,
  initialExpirationDate?: string | null,
  options?: { isAdmin?: boolean; isCustomDuration?: boolean; businessTodayStr?: string }
) => z.object({
  username: createUsernameZodSchema(t, true),
  email: z
    .string()
    .email(t('modal.validation.emailInvalid', { defaultValue: 'Vui lòng nhập địa chỉ email hợp lệ' }))
    .max(255, t('modal.validation.emailMax', { defaultValue: 'Tối đa 255 ký tự' })),
  fullName: z.string().max(255, t('modal.validation.fullNameMax', { defaultValue: 'Tối đa 255 ký tự' })).nullable().optional().or(z.literal('')),
  phone: z.string().max(50, t('modal.validation.phoneMax', { defaultValue: 'Tối đa 50 ký tự' })).nullable().optional().or(z.literal('')),
  role: z.enum(['ADMIN', 'AGENT', 'USER'] as const),
  dealerId: z.number().nullable().optional(),
  enabled: z.boolean(),
  allocatedDays: z.number().int().min(1, t('modal.validation.allocatedDaysMin', { defaultValue: 'Số ngày phân bổ phải lớn hơn 0' })).nullable().optional(),
  expirationDate: z
    .string()
    .nullable()
    .optional()
    .refine(
      (val) => isNotPastDate(val, initialExpirationDate),
      {
        message: t('modal.validation.pastDateNotAllowed', { defaultValue: 'Không được chọn ngày trong quá khứ.' }),
      }
    ),
  maxDevices: z.number().int().min(1, t('modal.validation.maxDevicesMin', { defaultValue: 'Tối thiểu 1 máy' })).max(50, t('modal.validation.maxDevicesMax', { defaultValue: 'Tối đa 50 máy' })).nullable().optional(),
  partCategoryIds: z.array(z.number()),
}).superRefine((data, ctx) => {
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

const defaultCreateSchema = getCreateSchema((_k, opts) => opts?.defaultValue || '')
const defaultEditSchema = getEditSchema((_k, opts) => opts?.defaultValue || '')

type CreateFormData = z.infer<typeof defaultCreateSchema>
type EditFormData = z.infer<typeof defaultEditSchema>

interface UserModalProps {
  open: boolean
  user: User | null
  onClose: () => void
  onSuccess: () => void
  onResetPassword?: (user: User) => void
}

export const UserModal: React.FC<UserModalProps> = ({
  open,
  user,
  onClose,
  onSuccess,
  onResetPassword,
}) => {
  const { t } = useTranslation(['users', 'common'])
  const { user: currentUser } = useAuthStore()
  const isAdmin = currentUser?.role === 'ADMIN'
  const isAgent = currentUser?.role === 'AGENT'

  const isEdit = !!user
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activeDealers, setActiveDealers] = useState<Dealer[]>([])
  const [loadingDealers, setLoadingDealers] = useState(false)

  // Package info for AGENT (or dealer under review)
  const [agentPackage, setAgentPackage] = useState<DealerPackageResponse | null>(null)
  const [partCategories, setPartCategories] = useState<PartLibraryCategory[]>([])
  const [loadingCategories, setLoadingCategories] = useState(false)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [categorySearch, setCategorySearch] = useState('')

  const filteredPartCategories = useMemo(() => {
    if (!categorySearch.trim()) return partCategories
    return partCategories.filter(c =>
      c.name.toLowerCase().includes(categorySearch.trim().toLowerCase())
    )
  }, [partCategories, categorySearch])

  // Duration selection states
  const [selectedPreset, setSelectedPreset] = useState<number>(360) // default 12 months (360 days)
  const [customDays, setCustomDays] = useState<number>(360)

  const businessTodayStr = useMemo(() => getBusinessTodayString(), [open])

  const schema = useMemo(
    () =>
      isEdit
        ? getEditSchema(t, user?.expirationDate, {
            isAdmin,
            isCustomDuration: selectedPreset === -1,
            businessTodayStr,
          })
        : getCreateSchema(t, {
            isAdmin,
            isCustomDuration: selectedPreset === -1,
            businessTodayStr,
          }),
    [isEdit, t, user?.expirationDate, isAdmin, selectedPreset, businessTodayStr]
  )
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CreateFormData | EditFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: '',
      email: '',
      fullName: '',
      phone: '',
      password: '',
      role: 'USER',
      dealerId: undefined,
      enabled: true,
      allocatedDays: 360,
      expirationDate: null,
      partCategoryIds: [],
    },
  })

  const watchedRole = watch('role')
  const watchedDealerId = watch('dealerId')
  const watchedExpirationDate = watch('expirationDate')

  // Load active part library categories
  useEffect(() => {
    if (open) {
      setLoadingCategories(true)
      setCategoriesError(null)
      partLibraryCategoryService
        .getActiveCategories()
        .then(cats => {
          setPartCategories(cats || [])
        })
        .catch(err => {
          console.error('Không thể tải danh mục kho mẫu & part:', err)
          setCategoriesError(t('modal.categoriesLoadError'))
        })
        .finally(() => {
          setLoadingCategories(false)
        })
    }
  }, [open])

  // Load package for AGENT
  useEffect(() => {
    if (open && isAgent) {
      dealerService
        .getMyPackage()
        .then(res => {
          setAgentPackage(res)
        })
        .catch(err => {
          console.error('Không thể tải thông tin gói đại lý:', err)
        })
    }
  }, [open, isAgent])

  // Load active dealers for Admin
  useEffect(() => {
    if (open && isAdmin) {
      setLoadingDealers(true)
      dealerService
        .getDealers({ status: 'ACTIVE', size: 200 })
        .then(res => {
          setActiveDealers(res.content || [])
        })
        .catch(err => {
          console.error('Không thể tải danh sách đại lý đang hoạt động', err)
        })
        .finally(() => {
          setLoadingDealers(false)
        })
    }
  }, [open, isAdmin])

  // Reset form
  useEffect(() => {
    if (open) {
      setErrorMessage(null)
      if (user) {
        const existingDays = user.allocatedDays && user.allocatedDays > 0 ? user.allocatedDays : 360
        const isPreset = DURATION_PRESET_CONFIG.some(p => p.days === existingDays)
        setSelectedPreset(isPreset ? existingDays : -1)
        setCustomDays(existingDays)

        reset({
          username: user.username || '',
          email: user.email || '',
          fullName: user.fullName || '',
          phone: user.phone || '',
          role: user.role,
          dealerId: user.dealerId ?? undefined,
          enabled: user.enabled ?? true,
          allocatedDays: existingDays,
          maxDevices: user.maxDevices ?? null,
          expirationDate: user.expirationDate || null,
          partCategoryIds: user.partCategoryIds || [],
        })
      } else {
        setSelectedPreset(360)
        setCustomDays(360)

        reset({
          username: '',
          email: '',
          fullName: '',
          phone: '',
          password: '',
          role: 'USER',
              dealerId: !isAdmin ? currentUser?.dealerId : undefined,
          enabled: true,
          allocatedDays: 360,
          expirationDate: null,
          partCategoryIds: [],
        })
      }
    }
  }, [open, user, reset, isAdmin, currentUser?.dealerId])

  // Synchronized duration & projected expiration calculation (Single Source of Truth in Admin Custom mode)
  const durationSummary = useMemo(
    () =>
      calculateUserDurationSummary({
        isAdmin,
        isEdit,
        role: (watchedRole || 'USER') as 'ADMIN' | 'AGENT' | 'USER',
        selectedPreset,
        customDays,
        directExpirationDate: watchedExpirationDate,
        existingUserAllocatedDays: user?.allocatedDays,
        existingUserExpirationDate: user?.expirationDate,
        businessTodayStr,
      }),
    [
      isAdmin,
      isEdit,
      watchedRole,
      selectedPreset,
      customDays,
      watchedExpirationDate,
      user?.allocatedDays,
      user?.expirationDate,
      businessTodayStr,
    ]
  )

  const effectiveAllocatedDays = durationSummary.allocatedDays

  // Keep form allocatedDays value in sync with selected duration mode
  useEffect(() => {
    if (!open) return
    if (isAgent || (isAdmin && watchedRole === 'USER')) {
      setValue('allocatedDays', effectiveAllocatedDays ?? null, {
        shouldValidate: effectiveAllocatedDays !== null && effectiveAllocatedDays > 0,
      })
    }
  }, [open, isAgent, isAdmin, watchedRole, effectiveAllocatedDays, setValue])

  const selectedDealer = useMemo(() => {
    if (!isAdmin || !watchedDealerId) return null
    return activeDealers.find(d => d.id === watchedDealerId) || null
  }, [isAdmin, watchedDealerId, activeDealers])

  // Quota and projected expiration calculations
  const quotaCalculations = useMemo(() => {
    const oldDays = durationSummary.oldDays
    const deltaDays = durationSummary.deltaDays
    const projectedExpStr = durationSummary.projectedExpirationDate
    const projectedExp = projectedExpStr ? dayjs(projectedExpStr, 'YYYY-MM-DD', true) : null

    const activePool = isAgent
      ? agentPackage
      : (isAdmin && watchedRole === 'USER' && selectedDealer
          ? {
              remainingAllocatedDays: selectedDealer.remainingAllocatedDays ?? 0,
              packageExpiryDate: selectedDealer.packageExpiryDate ?? null,
              packageStatus: selectedDealer.packageStatus ?? 'ACTIVE',
              expired: Boolean(selectedDealer.packageExpired),
              remainingAccounts: selectedDealer.remainingAccounts ?? 0,
              maxAccounts: selectedDealer.maxAccounts ?? 0,
            }
          : null)

    const remainingDays = activePool ? activePool.remainingAllocatedDays : 0
    const projectedRemaining =
      effectiveAllocatedDays !== null ? remainingDays - deltaDays : null

    // Quota validation errors (blocking for Agent; live warning for Admin with dealer)
    let poolWarning: string | null = null
    if (activePool) {
      if (activePool.expired) {
        poolWarning = `Gói đại lý đã hết hạn hiệu lực (${dayjs(activePool.packageExpiryDate).format('DD/MM/YYYY')}), không thể thao tác!`
      } else if (activePool.packageStatus !== 'ACTIVE') {
        poolWarning = `Gói đại lý đang ở trạng thái không hoạt động (${activePool.packageStatus})!`
      } else if (!isEdit && activePool.remainingAccounts <= 0) {
        poolWarning = `Đại lý đã đạt giới hạn tối đa ${activePool.maxAccounts} tài khoản!`
      } else if (effectiveAllocatedDays !== null && deltaDays > remainingDays) {
        poolWarning = `Quỹ ngày còn lại của đại lý không đủ! Còn lại ${remainingDays.toLocaleString()} ngày, cần thêm ${deltaDays.toLocaleString()} ngày.`
      } else if (
        activePool.packageExpiryDate &&
        projectedExp &&
        projectedExpStr &&
        projectedExpStr > activePool.packageExpiryDate
      ) {
        poolWarning = `Thời hạn tài khoản (${formatIsoDateVN(projectedExpStr)}) vượt quá ngày hết hạn của gói đại lý (${formatIsoDateVN(activePool.packageExpiryDate)})!`
      }
    }

    return {
      oldDays,
      deltaDays,
      projectedExp,
      projectedExpStr,
      remainingDays,
      projectedRemaining,
      quotaError: isAgent ? poolWarning : null,
      dealerPoolWarning: isAdmin ? poolWarning : null,
      hasActivePool: Boolean(activePool),
    }
  }, [durationSummary, effectiveAllocatedDays, isAgent, isAdmin, watchedRole, agentPackage, selectedDealer, isEdit])

  const handlePresetChange = (nextPreset: number) => {
    setSelectedPreset(nextPreset)
    if (isAdmin && watchedRole === 'USER') {
      if (nextPreset !== -1) {
        // Switching back to a fixed preset: clear stale custom direct expiration date
        setValue('expirationDate', isEdit ? (user?.expirationDate || null) : null, {
          shouldValidate: true,
        })
      } else if (!isEdit) {
        // Entering Custom mode: clear preset allocatedDays until direct expiration date is chosen
        setValue('allocatedDays', null, { shouldValidate: false })
      }
    } else if (nextPreset === -1 && (!customDays || customDays <= 0)) {
      setCustomDays(360)
    }
  }

  const onSubmit = async (data: CreateFormData | EditFormData) => {
    if (quotaCalculations.quotaError) {
      message.error(quotaCalculations.quotaError)
      return
    }

    setSubmitting(true)
    setErrorMessage(null)

    try {
      if (isEdit && user) {
        const editData = data as EditFormData
        const updatePayload: UpdateUserRequest = {
          username: editData.username?.trim() || undefined,
          email: editData.email.trim(),
          fullName: editData.fullName?.trim() || undefined,
          phone: editData.phone?.trim() || undefined,
          role: editData.role as Role,
          dealerId: editData.dealerId ? editData.dealerId : 0,
          enabled: editData.enabled ?? true,
          allocatedDays: isAgent
            ? (effectiveAllocatedDays ?? undefined)
            : (watchedRole === 'USER' ? (effectiveAllocatedDays ?? undefined) : undefined),
          expirationDate: isAgent
            ? (quotaCalculations.projectedExpStr ?? null)
            : (editData.expirationDate ? editData.expirationDate : null),
          ...(isAdmin ? { maxDevices: editData.maxDevices ?? 0 } : {}),
          partCategoryIds: editData.partCategoryIds || [],
        }
        await userService.updateUser(user.id, updatePayload)
        message.success(t('modal.saveSuccess'))
      } else {
        const createData = data as CreateFormData
        const createPayload: CreateUserRequest = {
          username: createData.username.trim(),
          email: createData.email.trim(),
          fullName: createData.fullName?.trim() || undefined,
          phone: createData.phone?.trim() || undefined,
          password: trimPassword(createData.password),
          role: !isAdmin ? 'USER' : (createData.role as Role),
          dealerId: !isAdmin ? currentUser?.dealerId : (createData.dealerId ?? undefined),
          enabled: createData.enabled ?? true,
          allocatedDays: isAgent
            ? (effectiveAllocatedDays ?? undefined)
            : (watchedRole === 'USER' ? (effectiveAllocatedDays ?? undefined) : undefined),
          expirationDate: isAgent
            ? (quotaCalculations.projectedExpStr ?? null)
            : (watchedRole === 'USER' && selectedPreset !== -1
                ? null
                : (createData.expirationDate ? createData.expirationDate : null)),
          partCategoryIds: createData.partCategoryIds || [],
        }
        await userService.createUser(createPayload)
        message.success(t('modal.createSuccess'))
      }
      onSuccess()
      onClose()
    } catch (err) {
      const apiError = extractApiError(err, isEdit ? t('modal.updateFailed') : t('modal.createFailed'))
      if (apiError.field && (apiError.field === 'username' || apiError.field === 'email' || apiError.field === 'password')) {
        setError(apiError.field as any, { type: 'server', message: apiError.message })
      }
      setErrorMessage(apiError.message)
    } finally {
      setSubmitting(false)
    }
  }

  const onInvalid = (formErrors: Record<string, unknown>) => {
    console.warn('Form validation failed:', formErrors)
    message.error(t('modal.validation.formCheck'))
  }

  const isFormBlocked = isAgent && Boolean(quotaCalculations.quotaError)

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingRight: 24 }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {isEdit
              ? `${t('modal.editTitle', { defaultValue: 'Cập nhật tài khoản người dùng' })}: ${user?.username}`
              : t('modal.addTitle', { defaultValue: 'Thêm mới tài khoản người dùng' })}
          </span>
          <span style={{ fontSize: 12, color: '#8A8983', fontWeight: 400 }}>
            {t('labels.requiredLegend', { ns: 'common', defaultValue: '* Trường bắt buộc' })}
          </span>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={[
        isAdmin && isEdit && onResetPassword && (
          <Button
            key="reset-password"
            icon={<KeyOutlined style={{ color: '#D97706' }} />}
            onClick={() => {
              onClose()
              if (user) onResetPassword(user)
            }}
            style={{ marginRight: 'auto' }}
          >
            Đặt lại mật khẩu
          </Button>
        ),
        <Button key="cancel" onClick={onClose} disabled={submitting}>
          {t('modal.cancel')}
        </Button>,
        <Button
          key="submit"
          type="primary"
          onClick={handleSubmit(onSubmit, onInvalid)}
          loading={submitting}
          disabled={isFormBlocked}
          style={{ background: '#6C3BD6', borderColor: '#6C3BD6' }}
        >
          {isEdit ? t('modal.saveChanges') : t('modal.createUser')}
        </Button>,
      ].filter(Boolean)}
      destroyOnClose
      width={620}
    >
      <div style={{ padding: '8px 0' }}>
        {errorMessage && (
          <Alert
            type="error"
            showIcon
            message={isEdit ? t('modal.updateFailed') : t('modal.createFailed')}
            description={errorMessage}
            style={{ marginBottom: 16 }}
            closable
            onClose={() => setErrorMessage(null)}
          />
        )}

        {/* Quota error alert for Agent */}
        {quotaCalculations.quotaError && (
          <Alert
            type="error"
            showIcon
            icon={<ExclamationCircleOutlined />}
            message={t("modal.quotaExceededTitle")}
            description={quotaCalculations.quotaError}
            style={{ marginBottom: 16 }}
          />
        )}

        <Form layout="vertical">
          <Form.Item
            label={t("modal.username")}
            validateStatus={'username' in errors && errors.username ? 'error' : ''}
            help={'username' in errors ? (errors as any).username?.message : undefined}
            required={!isEdit}
          >
            <Controller
              name="username"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  value={field.value ?? ""}
                  placeholder={t("modal.usernamePlaceholder")}
                  disabled={isEdit && !isAdmin}
                />
              )}
            />
          </Form.Item>

          <Form.Item
            label={t("modal.fullName")}
            validateStatus={errors.fullName ? 'error' : ''}
            help={errors.fullName?.message}
          >
            <Controller
              name="fullName"
              control={control}
              render={({ field }) => (
                <Input {...field} value={field.value ?? ""} placeholder={t("modal.fullNamePlaceholder")} />
              )}
            />
          </Form.Item>

          {!isAdmin ? (
            <Form.Item
              label={t("modal.dealer")}
              extra={
                <span style={{ fontSize: 11, color: '#6C3BD6' }}>
                  {t('modal.agentDealerAffiliationNotice')}
                </span>
              }
            >
              <Input
                value={
                  currentUser?.dealerName
                    ? `${currentUser.dealerCode ? currentUser.dealerCode + ' — ' : ''}${currentUser.dealerName}`
                    : (currentUser?.username || 'Đại lý của bạn')
                }
                disabled
                style={{ backgroundColor: '#FAF8FF', color: '#1f1f1f', fontWeight: 500, cursor: 'not-allowed' }}
              />
            </Form.Item>
          ) : (
            <Form.Item
              label={t("modal.dealer")}
              validateStatus={errors.dealerId ? 'error' : ''}
              help={errors.dealerId?.message}
              extra={
                <span style={{ fontSize: 11, color: '#8A8983' }}>
                  {t('modal.activeDealersHelp')}
                </span>
              }
            >
              <Controller
                name="dealerId"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    loading={loadingDealers}
                    placeholder={t("modal.dealerPlaceholder")}
                    allowClear
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                    }
                    options={activeDealers.map(d => {
                      const occupiedByOtherAgent =
                        watchedRole === 'AGENT' &&
                        Boolean(d.agentUserId) &&
                        d.agentUserId !== user?.id
                      const agentTag = d.agentUsername
                        ? ` · Đã có AGENT: @${d.agentUsername}`
                        : ' · Chưa có AGENT'
                      return {
                        value: d.id,
                        label: `${d.code} — ${d.name} (${d.region || 'Toàn quốc'})${watchedRole === 'AGENT' ? agentTag : ''}`,
                        disabled: occupiedByOtherAgent,
                      }
                    })}
                  />
                )}
              />
            </Form.Item>
          )}

          <Form.Item
            label={t("modal.email")}
            validateStatus={errors.email ? 'error' : ''}
            help={errors.email?.message}
            extra={!isEdit && <span style={{ fontSize: 11, color: '#8A8983' }}>{t('modal.loginEmailHelp')}</span>}
            required
          >
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  placeholder={t("modal.emailPlaceholder")}
                  onChange={e => {
                    field.onChange(e)
                  }}
                />
              )}
            />
          </Form.Item>

          <Form.Item
            label={t("modal.phone")}
            validateStatus={errors.phone ? 'error' : ''}
            help={errors.phone?.message}
          >
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <Input {...field} value={field.value ?? ""} placeholder={t("modal.phonePlaceholder")} />
              )}
            />
          </Form.Item>

          {!isEdit && (
            <Form.Item
              label={t("modal.initialPassword")}
              validateStatus={'password' in errors && errors.password ? 'error' : ''}
              help={'password' in errors ? errors.password?.message : undefined}
              required
            >
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <Input.Password
                    {...field}
                    placeholder={t("modal.passwordHelp")}
                  />
                )}
              />
            </Form.Item>
          )}

          <Form.Item
            label={t("modal.role")}
            validateStatus={errors.role ? 'error' : ''}
            help={errors.role?.message}
            required
          >
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select {...field} placeholder={t("modal.rolePlaceholder")} disabled={!isAdmin}>
                  {isAdmin && <Select.Option value="ADMIN">{t("modal.adminRole")}</Select.Option>}
                  {isAdmin && <Select.Option value="AGENT">{t("modal.agentRole")}</Select.Option>}
                  <Select.Option value="USER">{t("modal.userRole")}</Select.Option>
                </Select>
              )}
            />
          </Form.Item>

          {/* DURATION ALLOCATION SECTION FOR AGENT (OR ADMIN ALLOCATING PACKAGE) */}
          {(isAgent || (isAdmin && watchedRole === 'USER')) && (
            <Card
              size="small"
              style={{
                marginBottom: 20,
                borderRadius: 8,
                borderColor: '#DDD2FA',
                background: '#FAF9FE',
              }}
              title={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4A2A94' }}>
                  <ClockCircleOutlined />
                  <span>{t("modal.durationTitle")}</span>
                </div>
              }
            >
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: '#6E6D68', marginBottom: 8 }}>
                  {t("modal.durationHint")}
                </div>
                <Radio.Group
                  value={selectedPreset}
                  onChange={e => handlePresetChange(e.target.value)}
                  style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
                >
                  {DURATION_PRESET_CONFIG.map(preset => (
                    <Radio.Button
                      key={preset.days}
                      value={preset.days}
                      style={{ borderRadius: 4, fontSize: 12 }}
                    >
                      {t('modal.' + preset.key)}
                    </Radio.Button>
                  ))}
                </Radio.Group>
              </div>

              {selectedPreset === -1 && !isAdmin && (
                <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: '#35342F' }}>{t("modal.customDaysLabel")}</span>
                  <InputNumber
                    min={1}
                    max={10000}
                    value={customDays}
                    onChange={val => setCustomDays(val || 30)}
                    style={{ width: 140 }}
                    suffix={t("modal.daysSuffix")}
                  />
                  <span style={{ fontSize: 11, color: '#6E6D68' }}>
                    {t("modal.customMonthsApprox", { months: (customDays / 30).toFixed(1) })}
                  </span>
                </div>
              )}

              {selectedPreset === -1 && isAdmin && (
                <Alert
                  type="info"
                  showIcon
                  message={t('modal.customDirectDateHint', {
                    defaultValue: 'Đang dùng chế độ Tùy chỉnh theo trường "Ngày hết hạn tài khoản trực tiếp (Admin tùy chỉnh)" bên dưới.',
                  })}
                  style={{ marginBottom: 12, fontSize: 12 }}
                />
              )}

              {quotaCalculations.dealerPoolWarning && (
                <Alert
                  type="error"
                  showIcon
                  icon={<ExclamationCircleOutlined />}
                  message={quotaCalculations.dealerPoolWarning}
                  style={{ marginBottom: 12, fontSize: 12 }}
                />
              )}

              {/* Dynamic Quota & Expiry Calculation Box */}
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E9E6F5',
                  borderRadius: 6,
                  padding: '10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6D68' }}>{t("modal.allocatedDaysStandard")}</span>
                  <strong
                    data-testid="allocated-days-standard"
                    style={{
                      color: effectiveAllocatedDays !== null ? '#6C3BD6' : '#8A8983',
                      fontFamily: "'IBM Plex Mono', monospace",
                    }}
                  >
                    {effectiveAllocatedDays !== null
                      ? effectiveAllocatedDays < 30
                        ? `${effectiveAllocatedDays} ${t("modal.daysSuffix")}`
                        : t("modal.daysUnit", {
                            days: effectiveAllocatedDays,
                            months: Math.round(effectiveAllocatedDays / 30),
                          })
                      : t("modal.notSelectedYet", { defaultValue: "Chưa chọn ngày hết hạn" })}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#6E6D68' }}>{t("modal.projectedExpiry")}</span>
                  <strong
                    data-testid="projected-expiry"
                    style={{
                      color: quotaCalculations.projectedExpStr ? '#1B1B19' : '#8A8983',
                      fontFamily: "'IBM Plex Mono', monospace",
                    }}
                  >
                    {quotaCalculations.projectedExpStr
                      ? formatIsoDateVN(quotaCalculations.projectedExpStr)
                      : t("modal.notSelectedYet", { defaultValue: "Chưa chọn ngày hết hạn" })}
                  </strong>
                </div>

                {quotaCalculations.hasActivePool && (
                  <>
                    <div style={{ borderTop: '1px dashed #E4E3DE', marginTop: 4, paddingTop: 4 }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6E6D68' }}>{t("modal.dealerPoolAvailable")}</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
                        {quotaCalculations.remainingDays.toLocaleString()} {t("modal.daysSuffix")}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6E6D68' }}>{t("modal.requiredDelta")}</span>
                      <span
                        style={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          color:
                            effectiveAllocatedDays === null
                              ? '#8A8983'
                              : quotaCalculations.deltaDays > 0
                                ? '#C2452D'
                                : '#16A34A',
                        }}
                      >
                        {effectiveAllocatedDays === null
                          ? '—'
                          : `${quotaCalculations.deltaDays > 0 ? `-${quotaCalculations.deltaDays}` : `+${Math.abs(quotaCalculations.deltaDays)}`} ${t("modal.daysSuffix")}`}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#6E6D68' }}>{t("modal.remainingAfter")}</span>
                      <strong
                        style={{
                          fontFamily: "'IBM Plex Mono', monospace",
                          color:
                            quotaCalculations.projectedRemaining === null
                              ? '#8A8983'
                              : quotaCalculations.projectedRemaining >= 0
                                ? '#16A34A'
                                : '#DC2626',
                        }}
                      >
                        {quotaCalculations.projectedRemaining === null
                          ? '—'
                          : `${quotaCalculations.projectedRemaining.toLocaleString()} ${t("modal.daysSuffix")}`}
                      </strong>
                    </div>

                    {(agentPackage?.packageExpiryDate || selectedDealer?.packageExpiryDate) && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8A8983' }}>
                        <span>{t("modal.dealerPackageDeadline")}</span>
                        <span>
                          {formatIsoDateVN(
                            agentPackage?.packageExpiryDate || selectedDealer?.packageExpiryDate
                          )}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Card>
          )}

          {/* ADMIN DIRECT DATE PICKER (SINGLE SOURCE OF TRUTH WHEN CUSTOM DURATION SELECTED) */}
          {isAdmin && (
            <Form.Item
              label={t("modal.expirationDate")}
              required={durationSummary.isAdminDirectCustomMode}
              validateStatus={errors.expirationDate ? "error" : ""}
              help={errors.expirationDate?.message}
              extra={
                watchedRole === "ADMIN" ? (
                  <span style={{ fontSize: 11, color: "#D97706" }}>
                    {t("modal.notApplicableForAdmin")}
                  </span>
                ) : (
                  <span style={{ fontSize: 11, color: "#8A8983" }}>
                    {t("modal.expirationHelp")}
                  </span>
                )
              }
            >
              <Controller
                name="expirationDate"
                control={control}
                render={({ field }) => {
                  const dateObj = field.value ? dayjs(field.value, "YYYY-MM-DD", true) : null
                  return (
                    <DatePicker
                      value={dateObj && dateObj.isValid() ? dateObj : null}
                      onChange={d => {
                        const formatted = d ? d.format("YYYY-MM-DD") : null
                        field.onChange(formatted)
                        if (isAdmin && watchedRole === 'USER' && formatted && selectedPreset !== -1) {
                          setSelectedPreset(-1)
                        }
                      }}
                      format="DD/MM/YYYY"
                      placeholder={isEdit && !user?.expirationDate ? "Chưa thiết lập (Không hết hạn)" : "dd/MM/yyyy"}
                      style={{ width: "100%" }}
                      allowClear
                      disabledDate={
                        durationSummary.isAdminDirectCustomMode && !isEdit
                          ? current => disableDatesOnOrBeforeToday(current, businessTodayStr)
                          : disablePastDates
                      }
                    />
                  )
                }}
              />
            </Form.Item>
          )}

          {/* PHÂN QUYỀN DANH MỤC KHO MẪU & PART */}
          <Card
            size="small"
            style={{
              marginBottom: 20,
              borderRadius: 8,
              borderColor: '#E2E8F0',
              background: '#F8FAFC',
            }}
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#1E293B', fontWeight: 600 }}>
                <AppstoreOutlined style={{ color: '#6C3BD6' }} />
                <span>{t("modal.categoriesTitle")}</span>
              </div>
            }
          >
            {loadingCategories ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <Spin size="small" />
                <span style={{ marginLeft: 8, fontSize: 12, color: '#64748B' }}>{t("modal.loadingCategories")}</span>
              </div>
            ) : categoriesError ? (
              <Alert type="error" showIcon message={categoriesError} style={{ marginBottom: 8 }} />
            ) : (
              <Controller
                name="partCategoryIds"
                control={control}
                render={({ field }) => {
                  const selected = field.value || []
                  return (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <span style={{ fontSize: 12, color: '#64748B' }}>
                          {t("modal.selectCategoriesCount", { selected: selected.length, total: partCategories.length })}
                        </span>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <Button
                            size="small"
                            type="link"
                            onClick={() => field.onChange(partCategories.map(c => c.id))}
                            disabled={partCategories.length === 0}
                            style={{ padding: 0, fontSize: 12 }}
                          >
                            {t("modal.selectAll")}
                          </Button>
                          <span style={{ color: '#CBD5E1' }}>|</span>
                          <Button
                            size="small"
                            type="link"
                            onClick={() => field.onChange([])}
                            disabled={selected.length === 0}
                            style={{ padding: 0, fontSize: 12 }}
                          >
                            {t("modal.deselectAll")}
                          </Button>
                        </div>
                      </div>

                      {partCategories.length > 6 && (
                        <div style={{ marginBottom: 8 }}>
                          <Input
                            size="small"
                            placeholder={t("modal.searchCategoryQuick")}
                            prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
                            value={categorySearch}
                            onChange={e => setCategorySearch(e.target.value)}
                            allowClear
                          />
                        </div>
                      )}

                      {partCategories.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', padding: '8px 0' }}>
                          {t("modal.emptyCategories")}
                        </div>
                      ) : filteredPartCategories.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', padding: '8px 0' }}>
                          {t("modal.noMatchingCategories")}
                        </div>
                      ) : (
                        <div
                          style={{
                            maxHeight: 200,
                            overflowY: 'auto',
                            border: '1px solid #E2E8F0',
                            borderRadius: 6,
                            padding: '10px 12px',
                            background: '#FFFFFF',
                          }}
                        >
                          <Checkbox.Group
                            value={selected}
                            onChange={vals => field.onChange(vals)}
                            style={{ width: '100%' }}
                          >
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '8px 12px' }}>
                              {filteredPartCategories.map(cat => (
                                <Checkbox key={cat.id} value={cat.id} style={{ fontSize: 12.5 }}>
                                  {cat.name}
                                </Checkbox>
                              ))}
                            </div>
                          </Checkbox.Group>
                        </div>
                      )}

                      <div style={{ fontSize: 11, color: '#64748B', marginTop: 10 }}>
                        {t("modal.categoryPermissionHint")}
                      </div>
                    </div>
                  )
                }}
              />
            )}
          </Card>

          <Form.Item label={t("modal.status")} valuePropName="checked">
            <Controller
              name="enabled"
              control={control}
              render={({ field }) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    checkedChildren={t("modal.statusActive")}
                    unCheckedChildren={t("modal.statusLocked")}
                  />
                  <span style={{ fontSize: 13, color: field.value ? '#1E7E34' : '#C2452D' }}>
                    {field.value ? t('modal.activeStatusText') : t('modal.lockedStatusText')}
                  </span>
                </div>
              )}
            />
          </Form.Item>

          {isEdit && isAdmin && (
            <Form.Item
              label={t("modal.maxDevices")}
              validateStatus={'maxDevices' in errors && errors.maxDevices ? 'error' : ''}
              help={'maxDevices' in errors ? errors.maxDevices?.message : undefined}
              extra={
                <span style={{ fontSize: 11, color: '#8A8983' }}>
                  {t('modal.maxDevicesExtra', { count: user?.effectiveMaxDevices ?? 1 })}
                </span>
              }
            >
              <Controller
                name="maxDevices"
                control={control}
                render={({ field }) => (
                  <InputNumber
                    min={1}
                    max={50}
                    precision={0}
                    value={field.value ?? null}
                    onChange={v => field.onChange(v ?? null)}
                    placeholder={t("modal.maxDevicesPlaceholder")}
                    style={{ width: 140 }}
                    suffix={t("modal.devicesSuffix")}
                  />
                )}
              />
            </Form.Item>
          )}
        </Form>

        {isEdit && user && (
          <UserDevicesPanel userId={user.id} username={user.username} maxDevices={user.effectiveMaxDevices} />
        )}
      </div>
    </Modal>
  )
}
