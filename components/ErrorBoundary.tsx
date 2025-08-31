"use client"

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { AlertCircle, RefreshCw, Copy, Wifi, WifiOff, Database, CloudOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    this.setState({ error, errorInfo })
    
    // Send error to notification system if available
    this.sendErrorToNotification(error, errorInfo)
  }

  sendErrorToNotification = (error: Error, errorInfo: ErrorInfo) => {
    // Try to access the notification system through window object
    if (typeof window !== 'undefined' && (window as any).__NOTIFICATION_SYSTEM__) {
      const { addNotification } = (window as any).__NOTIFICATION_SYSTEM__
      
      let type: 'error' | 'warning' = 'error'
      let title = 'Application Error'
      let message = error.message || 'An unexpected error occurred'
      
      // Categorize errors
      if (error.message?.includes('NetSuite') || error.message?.includes('netsuite')) {
        type = 'error'
        title = '🔗 NetSuite Error'
        message = `NetSuite connection issue: ${error.message}`
      } else if (error.message?.includes('fetch') || error.message?.includes('network') || error.message?.includes('Failed to fetch')) {
        type = 'error'
        title = '🌐 Network Error'
        message = `Network connection issue: ${error.message}`
      } else if (error.message?.includes('auth') || error.message?.includes('token') || error.message?.includes('refresh')) {
        type = 'error'
        title = '🔒 Authentication Error'
        message = `Authentication issue: ${error.message}`
      } else if (error.message?.includes('data') || error.message?.includes('API')) {
        type = 'error'
        title = '📊 Data Fetch Error'
        message = `Data retrieval issue: ${error.message}`
      }
      
      addNotification(type, title, message)
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
  }

  handleCopyError = () => {
    if (this.state.error) {
      const errorText = `${this.state.error.message}\n\nStack trace:\n${this.state.error.stack}`
      navigator.clipboard?.writeText(errorText).catch(() => {
        // Fallback for clipboard issues
        console.log('Error details:', errorText)
      })
    }
  }

  render() {
    if (this.state.hasError) {
      const isNetworkError = this.state.error?.message?.includes('fetch') || 
                            this.state.error?.message?.includes('network') ||
                            this.state.error?.message?.includes('Failed to fetch')
      
      const isAuthError = this.state.error?.message?.includes('auth') ||
                         this.state.error?.message?.includes('token') ||
                         this.state.error?.message?.includes('refresh')
      
      const isClipboardError = this.state.error?.message?.includes('clipboard')
      
      const isNetSuiteError = this.state.error?.message?.includes('NetSuite') ||
                             this.state.error?.message?.includes('netsuite')
      
      const isDataError = this.state.error?.message?.includes('data') ||
                         this.state.error?.message?.includes('API')

      return (
        <div className="min-h-screen flex items-center justify-center bg-muted p-4">
          <div className="max-w-md w-full space-y-4">
            <Alert className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
              <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              <AlertTitle className="text-red-800">Something went wrong</AlertTitle>
              <AlertDescription className="text-red-700">
                {isNetworkError && (
                  <div className="flex items-center gap-2 mb-2">
                    <WifiOff className="h-4 w-4" />
                    <span>Network connection issue</span>
                  </div>
                )}
                {isAuthError && (
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="h-4 w-4" />
                    <span>Authentication error</span>
                  </div>
                )}
                {isNetSuiteError && (
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-4 w-4" />
                    <span>NetSuite connection error</span>
                  </div>
                )}
                {isDataError && (
                  <div className="flex items-center gap-2 mb-2">
                    <CloudOff className="h-4 w-4" />
                    <span>Data retrieval error</span>
                  </div>
                )}
                {isClipboardError && (
                  <div className="flex items-center gap-2 mb-2">
                    <Copy className="h-4 w-4" />
                    <span>Clipboard not supported</span>
                  </div>
                )}
                {!isNetworkError && !isAuthError && !isClipboardError && !isNetSuiteError && !isDataError && (
                  <span>An unexpected error occurred</span>
                )}
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <Button 
                onClick={this.handleRetry} 
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              
              <Button 
                onClick={this.handleCopyError} 
                variant="outline" 
                className="w-full"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Error Details
              </Button>
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-4 p-3 bg-secondary rounded-lg text-sm">
                <summary className="cursor-pointer font-medium">Error Details (Development)</summary>
                <pre className="mt-2 text-xs overflow-auto">
                  {this.state.error.stack}
                </pre>
              </details>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// Global error handler for unhandled promise rejections
export function setupGlobalErrorHandlers() {
  if (typeof window !== 'undefined') {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const error = event.reason
      
      // Send error to notification system
      sendErrorToNotification('Unhandled Promise Rejection', error)
      
      // Suppress known errors that are handled elsewhere
      if (error?.message?.includes('Failed to fetch') ||
          error?.message?.includes('refresh') ||
          error?.message?.includes('network') ||
          error?.message?.includes('clipboard')) {
        event.preventDefault()
        console.warn('Suppressed known error:', error.message)
        return
      }
      
      console.error('Unhandled promise rejection:', error)
    })

    // Handle general errors
    window.addEventListener('error', (event) => {
      const error = event.error
      
      // Send error to notification system
      sendErrorToNotification('Global Error', error)
      
      // Suppress known errors
      if (error?.message?.includes('Failed to fetch') ||
          error?.message?.includes('refresh') ||
          error?.message?.includes('network') ||
          error?.message?.includes('clipboard')) {
        event.preventDefault()
        console.warn('Suppressed known error:', error.message)
        return
      }
      
      console.error('Global error:', error)
    })
  }
}

// Function to send errors to notification system
function sendErrorToNotification(context: string, error: any) {
  if (typeof window !== 'undefined' && (window as any).__NOTIFICATION_SYSTEM__) {
    const { addNotification } = (window as any).__NOTIFICATION_SYSTEM__
    
    let type: 'error' | 'warning' = 'error'
    let title = 'System Error'
    let message = error?.message || 'An unexpected error occurred'
    
    // Categorize errors
    if (error?.message?.includes('NetSuite') || error?.message?.includes('netsuite')) {
      type = 'error'
      title = '🔗 NetSuite Error'
      message = `NetSuite connection issue: ${error.message}`
    } else if (error?.message?.includes('fetch') || error?.message?.includes('network') || error?.message?.includes('Failed to fetch')) {
      type = 'error'
      title = '🌐 Network Error'
      message = `Network connection issue: ${error.message}`
    } else if (error?.message?.includes('auth') || error?.message?.includes('token') || error?.message?.includes('refresh')) {
      type = 'error'
      title = '🔒 Authentication Error'
      message = `Authentication issue: ${error.message}`
    } else if (error?.message?.includes('data') || error?.message?.includes('API')) {
      type = 'error'
      title = '📊 Data Fetch Error'
      message = `Data retrieval issue: ${error.message}`
    } else if (context === 'Unhandled Promise Rejection') {
      type = 'error'
      title = '⚠️ Promise Error'
      message = `Async operation failed: ${error.message}`
    }
    
    addNotification(type, title, message)
  }
} 