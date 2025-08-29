'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Globe, Lock, Copy, Check, AlertTriangle } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

interface PublicAccessToggleProps {
  reportId: string
  isPublic: boolean
  publicKey?: string
  onToggle: (isPublic: boolean, newPublicKey?: string) => void
}

export default function PublicAccessToggle({ 
  reportId, 
  isPublic, 
  publicKey, 
  onToggle 
}: PublicAccessToggleProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleToggle = async (checked: boolean) => {
    setIsLoading(true)
    
    try {
      const response = await fetch('/api/saved-reports/public-toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reportId,
          makePublic: checked
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Pass the new public key to the parent component when making public
        const newPublicKey = checked ? result.data.publicKey : undefined
        onToggle(checked, newPublicKey)
        
        toast({
          title: checked ? 'Report made public' : 'Report made private',
          description: checked 
            ? 'Anyone with the link can now view this report'
            : 'This report is now private and only accessible to you',
        })
      } else {
        throw new Error(result.error || 'Failed to update report status')
      }
    } catch (error) {
      console.error('Error toggling public access:', error)
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update report status',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyPublicLink = () => {
    console.log('[PublicAccessToggle] Copying public link with key:', publicKey);
    if (publicKey) {
      const publicUrl = `${window.location.origin}/finance-report/public/${publicKey}`
      navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      toast({
        title: 'Link copied!',
        description: 'The public link has been copied to your clipboard',
      })
      setTimeout(() => setCopied(false), 2000)
      
      console.log('[PublicAccessToggle] Public link copied:', publicUrl);
    } else {
      console.error('[PublicAccessToggle] No public key available');
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {isPublic ? (
            <>
              <Globe className="h-5 w-5 text-green-600" />
              Public Access
            </>
          ) : (
            <>
              <Lock className="h-5 w-5 text-gray-600" />
              Private Access
            </>
          )}
        </CardTitle>
        <CardDescription>
          {isPublic 
            ? 'Anyone with the link can view this report without signing in'
            : 'Only you and invited users can access this report'
          }
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="flex items-center space-x-2">
          <Switch
            id="public-access"
            checked={isPublic}
            onCheckedChange={handleToggle}
            disabled={isLoading}
          />
          <Label htmlFor="public-access">
            {isPublic ? 'Public' : 'Private'}
          </Label>
        </div>

        {isPublic && publicKey && (
          <div className="space-y-3">
            <Alert className="border-green-200 bg-green-50">
              <Globe className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                This report is now publicly accessible. Share the link below with anyone you want to view the report.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="public-link" className="text-sm font-medium">
                Public Link
              </Label>
              <div className="flex space-x-2">
                <Input
                  id="public-link"
                  value={`${window.location.origin}/finance-report/public/${publicKey}`}
                  readOnly
                  className="flex-1"
                />
                <Button
                  onClick={copyPublicLink}
                  variant="outline"
                  size="sm"
                  className="whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>

            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800 text-sm">
                <strong>Note:</strong> Public reports can be viewed by anyone with the link. 
                Make sure you only share this link with people you trust.
              </AlertDescription>
            </Alert>
          </div>
        )}

        {!isPublic && (
          <Alert className="border-gray-200 bg-gray-50">
            <Lock className="h-4 w-4 text-gray-600" />
            <AlertDescription className="text-gray-800">
              This report is private. Only you and users you specifically invite can access it.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
