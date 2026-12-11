'use client'

import { useEffect, useState } from 'react'

export function useNotifications() {
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timeout)
  }, [toast])
  return {
    error,
    setError,
    toast,
    setToast,
    clear: () => {
      setError('')
      setToast('')
    },
  }
}
