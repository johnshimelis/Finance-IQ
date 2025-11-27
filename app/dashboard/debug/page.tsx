"use client"

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { getDataHybrid } from '@/app/actions/getDataHybrid'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'
import { NotificationTestPanel } from '@/app/components/NotificationTestPanel'

export default function DebugPage() {
  const { selectedInstance } = useNetSuiteInstance()
  const [financialData, setFinancialData] = useState<any>(null)
  const [accountsData, setAccountsData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [userComparison, setUserComparison] = useState<any>(null)
  const [showNotificationTest, setShowNotificationTest] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const supabase = createClient()
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Not authenticated')
        return
      }

      setCurrentUser(user)

      // Fetch financial data
      const financialResponse = await fetch(`/api/financial-data?userId=${user.id}&instanceId=${selectedInstance?.id}`)
      const financialResult = await financialResponse.json()
      
      if (financialResult.success && financialResult.data) {
        setFinancialData(financialResult.data)
      }

      // Fetch accounts data directly from NetSuite
      const accountsResult = await getDataHybrid({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: 'POST',
        body: {
          q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id"
        },
        instanceId: selectedInstance?.id,
      })
      
      if (accountsResult.data) {
        setAccountsData(accountsResult.data)
      }

      // Compare with other users (if admin)
      await compareUserData(supabase, user)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const compareUserData = async (supabase: any, currentUser: any) => {
    try {
      // Get all users with financial data
      const { data: allFinancialData, error } = await supabase
        .from('financial_data')
        .select('user_id, created_at, updated_at, date_range, start_date, end_date')
        .order('updated_at', { ascending: false })

      if (error) {
        console.error('Error fetching user comparison data:', error)
        return
      }

      setUserComparison({
        totalUsers: allFinancialData.length,
        users: allFinancialData,
        currentUserData: allFinancialData.find((d: any) => d.user_id === currentUser.id)
      })

    } catch (err) {
      console.error('Error comparing user data:', err)
    }
  }

  const analyzeData = () => {
    if (!financialData?.financial_data) return null

    const analysis: any = {
      totalPeriods: 0,
      periodsWithData: 0,
      uniqueAccountTypes: new Set<string>(),
      uniqueStatements: new Set<string>(),
      sampleData: [],
      accountTypeBreakdown: {},
      statementBreakdown: {},
      zeroValueAccounts: [],
      nonZeroValueAccounts: [],
      userInfo: {
        email: currentUser?.email,
        userId: currentUser?.id,
        dataLastUpdated: financialData?.updated_at,
        dataDateRange: financialData?.date_range,
        dataStartDate: financialData?.start_date,
        dataEndDate: financialData?.end_date
      }
    }

    Object.entries(financialData.financial_data).forEach(([period, data]: [string, any]) => {
      analysis.totalPeriods++
      
      if (Array.isArray(data) && data.length > 0) {
        analysis.periodsWithData++
        
        data.forEach((item: any) => {
          // Collect unique account types and statements
          if (item.account_type) {
            analysis.uniqueAccountTypes.add(item.account_type)
            analysis.accountTypeBreakdown[item.account_type] = (analysis.accountTypeBreakdown[item.account_type] || 0) + 1
          }
          
          if (item.statement) {
            analysis.uniqueStatements.add(item.statement)
            analysis.statementBreakdown[item.statement] = (analysis.statementBreakdown[item.statement] || 0) + 1
          }

          // Check for zero vs non-zero values
          const balance = parseFloat(item.balance) || 0
          if (balance === 0) {
            analysis.zeroValueAccounts.push({
              account_name: item.account_name,
              account_type: item.account_type,
              statement: item.statement,
              balance: item.balance
            })
          } else {
            analysis.nonZeroValueAccounts.push({
              account_name: item.account_name,
              account_type: item.account_type,
              statement: item.statement,
              balance: item.balance
            })
          }

          // Collect sample data
          if (analysis.sampleData.length < 10) {
            analysis.sampleData.push(item)
          }
        })
      }
    })

    return analysis
  }

  const analysis = analyzeData()

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading...</CardTitle>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Financial Data Debug Analysis</CardTitle>
          <CardDescription>
            Analysis of your financial data to identify why some accounts show zero values
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={fetchData} className="mb-4">
            Refresh Data
          </Button>

          {analysis && (
            <div className="space-y-6">
              {/* User Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Current User Information</CardTitle>
                  <CardDescription>
                    Details about the current user and their data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium">Email</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.email}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">User ID</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.userId}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Data Last Updated</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.dataLastUpdated}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Data Date Range</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.dataDateRange}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">Start Date</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.dataStartDate}</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium">End Date</div>
                      <div className="text-sm text-muted-foreground">{analysis.userInfo.dataEndDate}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* User Comparison */}
              {userComparison && (
                <Card>
                  <CardHeader>
                    <CardTitle>User Data Comparison</CardTitle>
                    <CardDescription>
                      Compare data across different users
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm font-medium">Total Users with Financial Data</div>
                        <div className="text-2xl font-bold">{userComparison.totalUsers}</div>
                      </div>
                      
                      <div>
                        <div className="text-sm font-medium">All Users</div>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {userComparison.users.map((user: any, index: number) => (
                            <div key={index} className="text-sm p-2 bg-muted rounded">
                              <div className="font-medium">User ID: {user.user_id}</div>
                              <div className="text-xs text-muted-foreground">
                                Created: {user.created_at} • Updated: {user.updated_at}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Date Range: {user.date_range} ({user.start_date} to {user.end_date})
                              </div>
                              {user.user_id === currentUser?.id && (
                                <Badge variant="default" className="mt-1">Current User</Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Basic Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{analysis.totalPeriods}</div>
                    <p className="text-xs text-muted-foreground">Total Periods</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{analysis.periodsWithData}</div>
                    <p className="text-xs text-muted-foreground">Periods with Data</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{analysis.uniqueAccountTypes.size}</div>
                    <p className="text-xs text-muted-foreground">Unique Account Types</p>
                  </CardContent>
                </Card>
              </div>

              {/* Account Types */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Types Found</CardTitle>
                  <CardDescription>
                    These are the account types in your NetSuite data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(analysis.uniqueAccountTypes).map((type: unknown) => (
                      <Badge key={type as string} variant="outline">
                        {type as string} ({analysis.accountTypeBreakdown[type as string]})
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Statements */}
              <Card>
                <CardHeader>
                  <CardTitle>Statements Found</CardTitle>
                  <CardDescription>
                    These are the statement types in your data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(analysis.uniqueStatements).map((statement: unknown) => (
                      <Badge key={statement as string} variant="outline">
                        {statement as string} ({analysis.statementBreakdown[statement as string]})
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Zero vs Non-Zero Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Zero Value Accounts ({analysis.zeroValueAccounts.length})</CardTitle>
                    <CardDescription>
                      Accounts with zero balance - these won't contribute to calculations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {analysis.zeroValueAccounts.slice(0, 20).map((item: any, index: number) => (
                        <div key={index} className="text-sm p-2 bg-muted rounded">
                          <div className="font-medium">{item.account_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {item.account_type} • {item.statement} • Balance: {item.balance}
                          </div>
                        </div>
                      ))}
                      {analysis.zeroValueAccounts.length > 20 && (
                        <div className="text-sm text-muted-foreground">
                          ... and {analysis.zeroValueAccounts.length - 20} more
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Non-Zero Value Accounts ({analysis.nonZeroValueAccounts.length})</CardTitle>
                    <CardDescription>
                      Accounts with actual values - these contribute to calculations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {analysis.nonZeroValueAccounts.slice(0, 20).map((item: any, index: number) => (
                        <div key={index} className="text-sm p-2 bg-muted rounded">
                          <div className="font-medium">{item.account_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {item.account_type} • {item.statement} • Balance: {item.balance}
                          </div>
                        </div>
                      ))}
                      {analysis.nonZeroValueAccounts.length > 20 && (
                        <div className="text-sm text-muted-foreground">
                          ... and {analysis.nonZeroValueAccounts.length - 20} more
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sample Data */}
              <Card>
                <CardHeader>
                  <CardTitle>Sample Data (First 10 Items)</CardTitle>
                  <CardDescription>
                    Raw data structure to understand the format
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs bg-muted p-4 rounded overflow-x-auto">
                    {JSON.stringify(analysis.sampleData, null, 2)}
                  </pre>
                </CardContent>
              </Card>

              {/* Notification System Test */}
              <Card>
                <CardHeader>
                  <CardTitle>Notification System Test</CardTitle>
                  <CardDescription>
                    Test the enhanced notification system for errors, warnings, and data fetching issues
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Button 
                      onClick={() => setShowNotificationTest(!showNotificationTest)}
                      variant={showNotificationTest ? "outline" : "default"}
                    >
                      {showNotificationTest ? "Hide" : "Show"} Notification Test Panel
                    </Button>
                    
                    {showNotificationTest && (
                      <div className="mt-4">
                        <NotificationTestPanel />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
} 