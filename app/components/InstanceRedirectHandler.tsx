'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'

interface InstanceRedirectHandlerProps {
  children: React.ReactNode
}

export function InstanceRedirectHandler({ children }: InstanceRedirectHandlerProps) {
  const { instances, loading, hasCheckedInstances } = useNetSuiteInstance()
  const router = useRouter()

  useEffect(() => {
    // Only redirect if we've checked for instances and found none
    if (hasCheckedInstances && instances.length === 0 && !loading) {
      // Don't redirect if we're already on post-onboarding or auth pages
      const currentPath = window.location.pathname
      const excludedPaths = ['/post-onboarding', '/log-in', '/sign-up', '/onboarding', '/auth']
      
      const shouldRedirect = !excludedPaths.some(path => currentPath.startsWith(path))
      
      if (shouldRedirect) {
        router.push('/post-onboarding')
      }
    }
  }, [hasCheckedInstances, instances.length, loading, router])

  return <>{children}</>
} 