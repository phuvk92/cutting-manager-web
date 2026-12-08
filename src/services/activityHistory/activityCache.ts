import { ActivityScope } from '@/types/activityHistory'

interface CacheEntry<T> {
  value: T
  expiresAt: number
  scopeKey: string
}

const DEFAULT_TTL_MS = 30_000
const store = new Map<string, CacheEntry<unknown>>()
let activeScopeKey = ''
let sessionEpoch = 0

export function buildScopeKey(scope?: Pick<ActivityScope, 'userId' | 'role' | 'dealerId'> | null): string {
  if (!scope) return 'anonymous'
  return `${scope.userId}:${scope.role}:${scope.dealerId ?? 'global'}`
}

export function getSessionEpoch(): number {
  return sessionEpoch
}

export function ensureActiveScope(scopeKey: string): void {
  if (activeScopeKey !== scopeKey) {
    store.clear()
    activeScopeKey = scopeKey
    sessionEpoch += 1
  }
}

export function clearActivityCache(): void {
  store.clear()
  activeScopeKey = ''
  sessionEpoch += 1
}

export function getCachedValue<T>(scopeKey: string, cacheKey: string): T | null {
  ensureActiveScope(scopeKey)
  const fullKey = `${scopeKey}::${cacheKey}`
  const entry = store.get(fullKey)
  if (!entry) return null
  if (entry.scopeKey !== scopeKey || Date.now() > entry.expiresAt) {
    store.delete(fullKey)
    return null
  }
  return entry.value as T
}

export function setCachedValue<T>(
  scopeKey: string,
  cacheKey: string,
  value: T,
  ttlMs = DEFAULT_TTL_MS
): void {
  ensureActiveScope(scopeKey)
  const fullKey = `${scopeKey}::${cacheKey}`
  store.set(fullKey, {
    value,
    expiresAt: Date.now() + ttlMs,
    scopeKey,
  })
}
