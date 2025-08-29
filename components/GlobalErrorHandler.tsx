"use client"

import { useEffect } from 'react'
import { setupGlobalErrorHandlers } from './ErrorBoundary'

export function GlobalErrorHandler() {
  useEffect(() => {
    setupGlobalErrorHandlers()
  }, [])

  return null
} 