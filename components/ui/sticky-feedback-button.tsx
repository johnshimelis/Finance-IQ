"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

import { MessageSquare, Lightbulb, CheckCircle, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { usePageName } from "@/app/context/PageContext"
import type { FeedbackType } from "@/types/feedback"

interface StickyFeedbackButtonProps {
  className?: string
}

export function StickyFeedbackButton({ className }: StickyFeedbackButtonProps) {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [showErrorDialog, setShowErrorDialog] = useState(false)
  const { toast } = useToast()
  const { pageName } = usePageName()

  // Get the current page name for dynamic labeling
  const getPageName = () => {
    // First, check if page name is set via context (for dynamic pages)
    if (pageName && pageName.trim()) return pageName

    if (typeof window === 'undefined') return 'this page'

    const pathname = window.location.pathname

    // Handle dynamic routes first
    if (pathname.startsWith('/dashboard/board/private/')) return 'Private Dashboard Management'
    if (pathname.startsWith('/dashboard/board/public/')) return 'Public Dashboard Management'
    if (pathname.startsWith('/dashboard/board/')) return 'Dashboard Management'
    if (pathname.startsWith('/dashboard/finance-report/private/')) return 'Private Finance Report Dashboard'
    if (pathname.startsWith('/dashboard/finance-report/public/')) return 'Public Finance Report Dashboard'
    if (pathname.startsWith('/dashboard/finance-report/') && pathname !== '/dashboard/finance-report') return 'Finance Report Dashboard'
    if (pathname.startsWith('/dashboard/netsuite/')) return 'NetSuite Integration'
    if (pathname.startsWith('/dashboard/forecast/')) return 'Forecast Dashboard'
    if (pathname.startsWith('/finance-report/private/')) return 'Private Finance Report'
    if (pathname.startsWith('/finance-report/public/')) return 'Public Finance Report'
    if (pathname.startsWith('/finance-report/') && pathname !== '/finance-report') return 'Finance Report'
    if (pathname.startsWith('/finances/')) return 'Financial Reports'

    const pageMap: { [key: string]: string } = {
      '/': 'Homepage',
      '/dashboard': 'Dashboard',
      '/dashboard/board': 'Dashboard Management',
      '/dashboard/settings': 'Settings',
      '/dashboard/tables': 'Data Tables',
      '/dashboard/forecast': 'Forecast',
      '/dashboard/forecast/microforecast': 'Micro Forecast',
      '/dashboard/finance-report': 'Finance Report Dashboard',
      '/dashboard/budget': 'Budget Management',
      '/dashboard/debug': 'Debug Console',
      '/dashboard/netsuite': 'NetSuite Integration',
      '/dashboard/netsuite/query': 'NetSuite Query',
      '/dashboard/netsuite/debug': 'NetSuite Debug',
      '/finance-report': 'Finance Reports',
      '/finances/balance-sheet': 'Balance Sheet',
      '/profile': 'Profile',
      '/onboarding': 'Onboarding',
      '/post-onboarding': 'Post Onboarding',
      '/reports': 'Reports',
      '/log-in': 'Login',
      '/sign-up': 'Sign Up',
      '/forgot-password': 'Forgot Password',
      '/reset-password': 'Reset Password',
      '/test-feedback': 'test page',
      '/test': 'test page'
    }

    return pageMap[pathname] || pathname.split('/').filter(Boolean).pop() || 'current page'
  }

  const handleSubmit = async () => {
    if (!description.trim()) {
      toast({
        title: "Error",
        description: "Please provide feedback description",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
          const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: description.trim(),
        feedback_type: 'page', // Default to page feedback
        target_id: window.location.pathname,
        target_name: document.title || window.location.pathname,
      }),
    })

      if (response.ok) {
        setOpen(false)
        setDescription("")
        setShowSuccessDialog(true)
      } else {
        throw new Error('Failed to submit feedback')
      }
    } catch (error) {
      setShowErrorDialog(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setDescription("")
    }
    setOpen(newOpen)
  }

  return (
    <>
      {/* Sticky Feedback Button */}
      <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
        <Button
          onClick={() => setOpen(true)}
          className="h-12 w-12 rounded-full shadow-lg bg-blue-600 hover:bg-blue-700 text-white border-0 transition-all duration-200 hover:scale-105"
          size="icon"
        >
          <MessageSquare className="h-5 w-5 text-white" />
        </Button>
      </div>

      {/* Feedback Dialog */}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[500px] bg-background">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Help us improve FinanceIQ
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {/* Feedback Description */}
            <div className="space-y-2">
              <Label htmlFor="feedback-description">Your feedback on {getPageName()}</Label>
              <Textarea
                id="feedback-description"
                placeholder="Describe your experience, suggestions, or issues..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Feedback Tips */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-medium text-blue-800 dark:text-blue-300">Tips for great feedback:</span>
              </div>
              <ul className="text-sm text-blue-700 space-y-1">
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>Be specific about what you're experiencing or suggesting</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>Include context about your use case or workflow</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>Mention any error messages or unexpected behavior</span>
                </li>
              </ul>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                  Submitting...
                </>
              ) : (
                "Submit Feedback"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md bg-background">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <DialogTitle className="text-lg font-medium text-foreground mb-2">
              Thank You!
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Your feedback has been submitted successfully. We appreciate your input and will review it shortly.
            </DialogDescription>
          </div>
          <DialogFooter>
            <Button 
              onClick={() => setShowSuccessDialog(false)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="sm:max-w-md bg-background">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <DialogTitle className="text-lg font-medium text-foreground mb-2">
              Submission Failed
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              We couldn't submit your feedback. Please try again or contact support if the issue persists.
            </DialogDescription>
          </div>
          <DialogFooter className="flex gap-3">
            <Button 
              variant="outline"
              onClick={() => setShowErrorDialog(false)}
              className="border-border text-foreground hover:bg-muted"
            >
              Close
            </Button>
            <Button 
              onClick={() => {
                setShowErrorDialog(false)
                setOpen(true)
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Try Again
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
} 