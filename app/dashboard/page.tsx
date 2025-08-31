"use client"
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoadingScreen } from '@/components/ui/loading'
import DashboardView from './dashboardView'

export default function DashboardPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        // Fetch profile status from API
        const response = await fetch('/api/user-profile/status')
        
        // If not authenticated, redirect to login
        if (response.status === 401) {
          router.push('/log-in')
          return
        }

        const data = await response.json()
        
        // If not authenticated, redirect to login
        if (!data.authenticated) {
          router.push('/log-in')
          return
        }
        
        // If setup is required, redirect to onboarding
        if (data.setupRequired) {
          router.push('/onboarding?setup=required')
          return
        }
        
        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push('/onboarding')
          return
        }
        
        // Fetch user details
        const userResponse = await fetch('/api/user')
        if (!userResponse.ok) {
          throw new Error('Failed to fetch user details')
        }
        
        const userData = await userResponse.json()
        setUser(userData.user)
        setIsLoading(false)
      } catch (err) {
        console.error('Error checking profile status:', err)
        setError('Failed to load dashboard. Please try again.')
        setIsLoading(false)
      }
    }
    
    checkProfileStatus()
  }, [router])

  if (isLoading) {
    return (
      <LoadingScreen />
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-4 bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <DashboardView />
    </div>
  )
}