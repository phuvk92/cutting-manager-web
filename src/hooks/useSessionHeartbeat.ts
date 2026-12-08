import { useEffect, useRef } from 'react'
import { authService } from '@/services/auth/authService'
import { useAuthStore } from '@/stores/authStore'

const HEARTBEAT_INTERVAL_MS = 30_000
const MIN_GAP_MS = 5_000

/**
 * Sends Web Portal presence heartbeat every 30s while authenticated & tab visible.
 * Pauses automatically when tab is hidden; triggers immediate heartbeat on focus/visible.
 * Stops cleanly on logout or 401 auth:logout.
 */
export function useSessionHeartbeat(): void {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const lastSentAtRef = useRef<number>(0)
  const stoppedRef = useRef<boolean>(false)

  useEffect(() => {
    if (!isAuthenticated) {
      stoppedRef.current = true
      return
    }

    stoppedRef.current = false

    const sendHeartbeat = () => {
      if (stoppedRef.current) return
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return
      }
      const now = Date.now()
      if (now - lastSentAtRef.current < MIN_GAP_MS) {
        return
      }
      lastSentAtRef.current = now
      authService.heartbeat().catch(() => {
        // Ignore transient network errors; 401 is handled by axiosClient interceptor
      })
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat()
      }
    }

    const handleAuthLogout = () => {
      stoppedRef.current = true
    }

    sendHeartbeat()
    const timer = window.setInterval(sendHeartbeat, HEARTBEAT_INTERVAL_MS)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('auth:logout', handleAuthLogout)

    return () => {
      stoppedRef.current = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('auth:logout', handleAuthLogout)
    }
  }, [isAuthenticated])
}
