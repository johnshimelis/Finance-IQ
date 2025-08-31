'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, AlertCircle, Info } from 'lucide-react'
import Navbar from '@/components/navbar2'

export default function NetSuiteDebugPage() {
  const [debugInfo, setDebugInfo] = useState<any>({})

  useEffect(() => {
    // Get debug information
    setDebugInfo({
      currentUrl: window.location.href,
      origin: window.location.origin,
      nextPublicSiteUrl: process.env.NEXT_PUBLIC_SITE_URL,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    })
  }, [])

  const expectedRedirectUri = `${debugInfo.origin}/api/auth/netsuite/callback`
  const envRedirectUri = `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/netsuite/callback`

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 p-8 bg-muted">
        <div className="max-w-4xl mx-auto space-y-8">
          <h1 className="text-3xl font-bold">NetSuite OAuth2 Debug Information</h1>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                Environment Configuration
              </CardTitle>
              <CardDescription>
                Check your NetSuite OAuth2 configuration settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="font-semibold">Current Application URL</h3>
                  <code className="block p-2 bg-secondary rounded text-sm">
                    {debugInfo.currentUrl}
                  </code>
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-semibold">Expected Redirect URI</h3>
                  <code className="block p-2 bg-secondary rounded text-sm">
                    {expectedRedirectUri}
                  </code>
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-semibold">Environment Redirect URI</h3>
                  <code className="block p-2 bg-secondary rounded text-sm">
                    {envRedirectUri || 'Not set'}
                  </code>
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-semibold">NEXT_PUBLIC_SITE_URL</h3>
                  <code className="block p-2 bg-secondary rounded text-sm">
                    {process.env.NEXT_PUBLIC_SITE_URL || 'Not set'}
                  </code>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>NetSuite Integration Setup Checklist</CardTitle>
              <CardDescription>
                Ensure all these items are configured correctly in your NetSuite account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">NetSuite Integration Record</h4>
                    <p className="text-sm text-muted-foreground">
                      Navigate to Setup → Integration → Manage Integrations → New
                    </p>
                    <ul className="text-sm text-muted-foreground mt-1 ml-4 list-disc">
                      <li>Name: FinanceIQ OAuth 2.0</li>
                      <li>State: Enabled</li>
                      <li>Authorization Code Grant: ✅ Enabled</li>
                      <li>Rest Web Services: ✅ Enabled</li>
                      <li>PKCE Support: ✅ Enabled (required for security)</li>
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Redirect URI Configuration</h4>
                    <p className="text-sm text-muted-foreground">
                      In your NetSuite Integration record, add this exact redirect URI:
                    </p>
                    <code className="block p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-sm mt-1">
                      {expectedRedirectUri}
                    </code>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Environment Variables</h4>
                    <p className="text-sm text-muted-foreground">
                      Ensure these environment variables are set:
                    </p>
                    <ul className="text-sm text-muted-foreground mt-1 ml-4 list-disc">
                      <li>NETSUITE_CLIENT_ID (Consumer Key from Integration)</li>
                      <li>NETSUITE_CLIENT_SECRET (Consumer Secret from Integration)</li>
                      <li>NETSUITE_ACCOUNT_ID (e.g., TD2968907)</li>
                      <li>NEXT_PUBLIC_SITE_URL (Your application URL)</li>
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">User Role Permissions</h4>
                    <p className="text-sm text-muted-foreground">
                      Your NetSuite user must have:
                    </p>
                    <ul className="text-sm text-muted-foreground mt-1 ml-4 list-disc">
                      <li>Rest Web Services permission</li>
                      <li>Access to accounts, classes, departments, locations, subsidiaries</li>
                      <li>Permission to view financial data</li>
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">NetSuite Features</h4>
                    <p className="text-sm text-muted-foreground">
                      Enable these features in Setup → Company → Enable Features:
                    </p>
                    <ul className="text-sm text-muted-foreground mt-1 ml-4 list-disc">
                      <li>SuiteCloud → SuiteScript</li>
                      <li>SuiteCloud → SuiteTalk (REST Web Services)</li>
                      <li>SuiteCloud → OAuth 2.0</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Common Issues and Solutions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="p-3 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded">
                  <h4 className="font-medium text-red-800">Error: "Invalid login attempt"</h4>
                  <p className="text-sm text-red-700 mt-1">
                    This usually means the redirect URI in NetSuite doesn't exactly match your application URL.
                    Make sure the redirect URI in your NetSuite Integration record is exactly: <br/>
                    <code className="bg-red-100 px-1 rounded">{expectedRedirectUri}</code>
                  </p>
                </div>

                <div className="p-3 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded">
                  <h4 className="font-medium text-red-800">Error: "Invalid grant" during token exchange</h4>
                  <p className="text-sm text-red-700 mt-1">
                    This error occurs when PKCE (Proof Key for Code Exchange) parameters are missing or incorrect.
                    Our implementation now includes PKCE support with code_challenge and code_verifier parameters.
                    Make sure your NetSuite integration supports PKCE and has the latest OAuth 2.0 features enabled.
                  </p>
                </div>

                <div className="p-3 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 rounded">
                  <h4 className="font-medium text-red-800">Error: "Wrong role or account?"</h4>
                  <p className="text-sm text-red-700 mt-1">
                    Your user account may not have the necessary permissions. Contact your NetSuite administrator
                    to ensure your role has Rest Web Services permission and access to financial data.
                  </p>
                </div>

                <div className="p-3 border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20 rounded">
                  <h4 className="font-medium text-yellow-800 dark:text-yellow-300">OAuth 2.0 Not Available</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    If OAuth 2.0 authorization is not available, ensure the OAuth 2.0 feature is enabled
                    in Setup → Company → Enable Features → SuiteCloud → Manage Authentication.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Debug Information</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs bg-secondary p-3 rounded overflow-auto">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
} 