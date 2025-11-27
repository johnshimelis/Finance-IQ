import { createClient } from './client'

/**
 * Utility functions for handling Supabase authentication
 */

export async function getSessionWithRetry(maxRetries = 3): Promise<any> {
  const supabase = createClient()
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const { data, error } = await supabase.auth.getSession()
      
      if (error) {
        console.warn(`Auth attempt ${attempt} failed:`, error.message)
        
        // If it's a network error, wait before retrying
        if (error.message.includes('fetch') || error.message.includes('network')) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
          continue
        }
        
        // For other errors, throw immediately
        throw error
      }
      
      return data
    } catch (error) {
      if (attempt === maxRetries) {
        console.error('Max auth retries reached:', error)
        throw error
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
    }
  }
}

export async function getUserWithRetry(maxRetries = 3): Promise<any> {
  const supabase = createClient()
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const { data, error } = await supabase.auth.getUser()
      
      if (error) {
        console.warn(`Get user attempt ${attempt} failed:`, error.message)
        
        // If it's a network error, wait before retrying
        if (error.message.includes('fetch') || error.message.includes('network')) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
          continue
        }
        
        // For other errors, throw immediately
        throw error
      }
      
      return data
    } catch (error) {
      if (attempt === maxRetries) {
        console.error('Max get user retries reached:', error)
        throw error
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
    }
  }
}

export function isNetworkError(error: any): boolean {
  if (!error) return false
  
  const errorMessage = error.message?.toLowerCase() || ''
  return errorMessage.includes('fetch') || 
         errorMessage.includes('network') || 
         errorMessage.includes('connection') ||
         errorMessage.includes('timeout')
}

export function handleAuthError(error: any): string {
  if (!error) return 'Unknown authentication error'
  
  if (isNetworkError(error)) {
    return 'Network connection issue. Please check your internet connection and try again.'
  }
  
  if (error.message?.includes('JWT')) {
    return 'Authentication token expired. Please sign in again.'
  }
  
  if (error.message?.includes('refresh')) {
    return 'Session expired. Please sign in again.'
  }
  
  return error.message || 'Authentication failed. Please try again.'
} 