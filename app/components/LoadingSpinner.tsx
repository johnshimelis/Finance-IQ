"use client"

import { useLoading } from '@/app/context/LoadingContext'
import { useOptimisticNavigation } from '@/app/context/OptimisticNavigationContext'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'

export function LoadingSpinner() {
  const { isLoading, loadingMessage } = useLoading()
  const { isNavigating } = useOptimisticNavigation()
  const [visible, setVisible] = useState(false)
  
  // Don't show the small spinner if full-page loading is active
  const shouldShow = isLoading && !isNavigating
  
  useEffect(() => { 
    // Small delay before showing the spinner to avoid flashing for very quick operations
    let timeout: NodeJS.Timeout
    
    if (shouldShow) {
      timeout = setTimeout(() => {
        setVisible(true)
      }, 300)
    } else {
      // Add a small delay before hiding to ensure smooth transitions
      timeout = setTimeout(() => {
        setVisible(false)
      }, 500)
    }
    
    return () => {
      clearTimeout(timeout)
    }
  }, [shouldShow])
  
  if (!visible && !shouldShow) return null;
  

  return (
    <div className={cn(
      "fixed bottom-4 right-4 bg-card shadow-lg rounded-md py-2 px-4 flex items-center gap-2 transition-all duration-300 z-50",
      visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
    )}>
      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      {/* <span className="text-sm text-foreground">
        {loadingMessage || "Loading..."}
      </span> */}
    </div>
  )
} 