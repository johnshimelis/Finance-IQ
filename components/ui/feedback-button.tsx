"use client"

import React, { useState } from "react"
import { MessageSquare, Lightbulb, CheckCircle, AlertCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { FeedbackType } from "@/types/feedback"

interface FeedbackButtonProps {
  /**
   * The type of feedback being submitted
   */
  feedbackType: FeedbackType
  /**
   * Optional target ID for the component/feature
   */
  targetId?: string
  /**
   * Human-readable name for the target
   */
  targetName?: string
  /**
   * Custom className for the button
   */
  className?: string
  /**
   * Button variant to use
   */
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary" | "link"
  /**
   * Button size
   */
  size?: "default" | "sm" | "lg" | "icon"
  /**
   * Custom button text
   */
  children?: React.ReactNode
  /**
   * Whether to show the button as an icon only
   */
  iconOnly?: boolean
}

export function FeedbackButton({
  feedbackType,
  targetId,
  targetName,
  className,
  variant = "outline",
  size = "sm",
  children,
  iconOnly = false
}: FeedbackButtonProps) {
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [showErrorDialog, setShowErrorDialog] = useState(false)
  const { toast } = useToast()

  // Get the component/feature name for dynamic labeling
  const getComponentName = () => {
    if (targetName) {
      return targetName
    }
    if (typeof window !== 'undefined') {
      // Try to find the first h1
      const h1 = document.querySelector('h1');
      if (h1 && h1.textContent && h1.textContent.trim().length > 0) {
        return h1.textContent.trim();
      }
      // Try to find the first h2
      const h2 = document.querySelector('h2');
      if (h2 && h2.textContent && h2.textContent.trim().length > 0) {
        return h2.textContent.trim();
      }
      // Fallback to page name
      const pathname = window.location.pathname
      const pageMap: { [key: string]: string } = {
        '/': 'homepage',
        '/dashboard': 'dashboard',
        '/dashboard/settings': 'settings',
        '/dashboard/tables': 'data tables',
        '/dashboard/forecast': 'forecast',
        '/finance-report': 'finance reports',
        '/chat': 'chat bot',
        '/cfo-chat': 'CFO chat',
        '/profile': 'profile',
        '/onboarding': 'onboarding',
        '/log-in': 'login page',
        '/sign-up': 'signup page',
        '/forgot-password': 'password reset',
        '/test-feedback': 'test page'
      }
      return pageMap[pathname] || 'this feature'
    }
    return 'this feature'
  }

  const handleSubmit = async () => {
    if (!description.trim()) {
      toast({
        title: "Feedback Required",
        description: "Please provide some feedback before submitting.",
        variant: "destructive"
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
          feedback_type: feedbackType,
          target_id: targetId || window.location.pathname,
          target_name: targetName || document.title || window.location.pathname,
        }),
      })

      const result = await response.json()

      if (result.success) {
        setOpen(false)
        setDescription("")
        setShowSuccessDialog(true)
      } else {
        throw new Error(result.error || 'Failed to submit feedback')
      }
    } catch (error: any) {
      console.error('Error submitting feedback:', error)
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
      {/* Feedback Button */}
      <Button
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        variant={variant}
        size={size}
        className={cn(
          iconOnly && "h-8 w-8 p-0",
          className
        )}
      >
        {iconOnly ? (
          <MessageSquare className="h-4 w-4" />
        ) : (
          <>
            <MessageSquare className="h-4 w-4" />
            {children || "Feedback"}
          </>
        )}
      </Button>

      {/* Feedback Dialog */}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg md:w-full sm:max-w-[500px]"
            onPointerDownOutside={(e) => e.stopPropagation()}
            onEscapeKeyDown={(e) => e.stopPropagation()}
            onInteractOutside={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
              variant="ghost"
              size="icon"
              className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none h-6 w-6"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </Button>
          <DialogHeader onClick={(e) => e.stopPropagation()}>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Help us improve FinanceIQsdafs
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            {/* Feedback Description */}
            <div className="space-y-2"  onClick={(e) => e.stopPropagation()}>
              <Label htmlFor="feedback-description">Your feedback on {getComponentName()}</Label>
              <Textarea
                id="feedback-description"
                placeholder={`Describe your experience, suggestions, or issues with ${getComponentName()}...`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>
            {/* Feedback Tips */}
            <div onClick={(e) => e.stopPropagation()} className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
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

          <DialogFooter onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
            >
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
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md bg-background"  onClick={(e) => e.stopPropagation()}>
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
          <DialogFooter onClick={(e) => e.stopPropagation()}>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                setShowSuccessDialog(false);
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="sm:max-w-md bg-background" onClick={(e) => e.stopPropagation()}>
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <DialogTitle  onClick={(e) => e.stopPropagation()} className="text-lg font-medium text-foreground mb-2">
              Submission Failed
            </DialogTitle>
            <DialogDescription onClick={(e) => e.stopPropagation()} className="text-muted-foreground">
              We couldn't submit your feedback. Please try again or contact support if the issue persists.
            </DialogDescription>
          </div>
          <DialogFooter className="flex gap-3"  onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setShowErrorDialog(false);
              }}
              className="border-border text-foreground hover:bg-muted"
            >
              Close
            </Button>
            <Button
              onClick={(e) => {
                e.stopPropagation();
                setShowErrorDialog(false);
                setOpen(true);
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