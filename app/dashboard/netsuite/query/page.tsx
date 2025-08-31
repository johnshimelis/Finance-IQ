"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Database, 
  Play, 
  Copy, 
  Download, 
  Loader2, 
  CheckCircle, 
  AlertCircle,
  Code,
  Table,
  FileText
} from 'lucide-react'
import { toast } from 'sonner'
import { getDataOAuth2 } from '@/app/actions/getDataOAuth2'
import Navbar from '@/components/navbar2'
import { copyToClipboard, getClipboardErrorMessage } from '@/utils/clipboard'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'

// Sample queries for quick testing
const sampleQueries = [
  {
    name: "All Accounts",
    description: "Get all active accounts",
    query: `SELECT 
  a.id,
  a.acctname as account_name,
  a.acctnumber as account_number,
  a.accttype as account_type,
  a.isinactive as is_inactive
FROM account a
WHERE a.isinactive = false
ORDER BY a.accttype, a.acctname
LIMIT 100`
  },
  {
    name: "Financial Summary",
    description: "Current month financial summary",
    query: `SELECT 
  CASE 
    WHEN tal.accounttype IN ('Bank','Accounts Receivable','Other Asset','Other Current Asset','Fixed Asset','Deferred Expense','Accounts Payable','Other Current Liability','Deferred Revenue','Equity','Non Posting') 
    THEN 'Balance Sheet' 
    WHEN tal.accounttype IN ('Income','Cost of Goods Sold','Expense','Other Expense','Other Income') 
    THEN 'Income Statement' 
    ELSE 'Balance Sheet' 
  END AS statement,
  tal.accounttype AS account_type,
  a.acctnumber AS account_number,
  CASE 
    WHEN INSTR(a.acctname,':') > 0 
    THEN SUBSTR(a.acctname,INSTR(a.acctname,':')+2) 
    ELSE a.acctname 
  END AS account_name,
  SUM(NVL(tal.debit,0)-NVL(tal.credit,0)) AS balance
FROM transactionaccountingline tal
JOIN account a ON tal.account=a.id
JOIN transaction t ON tal.transaction=t.id
JOIN accountingperiod ap ON t.postingperiod=ap.id
WHERE tal.posting='T'
  AND ap.startdate >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), 0)
  AND ap.enddate <= LAST_DAY(SYSDATE)
GROUP BY tal.accounttype, a.acctnumber, a.acctname
ORDER BY statement, tal.accounttype, a.acctname
LIMIT 50`
  },
  {
    name: "Recent Transactions",
    description: "Last 10 transactions",
    query: `SELECT 
  t.id,
  t.tranid as transaction_id,
  t.type as transaction_type,
  t.trandate as transaction_date,
  t.total,
  e.entityid as entity
FROM transaction t
LEFT JOIN entity e ON t.entity = e.id
WHERE t.trandate >= ADD_MONTHS(SYSDATE, -1)
ORDER BY t.trandate DESC
LIMIT 10`
  },
  {
    name: "Customers",
    description: "Active customers list",
    query: `SELECT 
  c.id,
  c.entityid as customer_id,
  c.companyname as company_name,
  c.email,
  c.phone,
  c.isinactive as is_inactive
FROM customer c
WHERE c.isinactive = false
ORDER BY c.companyname
LIMIT 25`
  }
]

export default function NetSuiteQueryPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [executionTime, setExecutionTime] = useState<number | null>(null)
  const { selectedInstance } = useNetSuiteInstance()
  const executeQuery = async () => {
    if (!query.trim()) {
      toast.error('Please enter a query')
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)
    
    const startTime = Date.now()

    try {
      const result = await getDataOAuth2({
        url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: 'POST',
        body: { q: query.trim() },
        instanceId: selectedInstance?.id  
      })

      const endTime = Date.now()
      setExecutionTime(endTime - startTime)

      if (result.error) {
        setError(result.error)
        toast.error('Query failed')
      } else {
        setResults(result.data)
        toast.success(`Query executed successfully in ${endTime - startTime}ms`)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to execute query')
      toast.error('Query execution failed')
    } finally {
      setLoading(false)
    }
  }

  const loadSampleQuery = (sampleQuery: string) => {
    setQuery(sampleQuery)
    setResults(null)
    setError(null)
  }

  const handleCopyToClipboard = async (text: string) => {
    const success = await copyToClipboard(text)
    if (success) {
      toast.success('Copied to clipboard')
    } else {
      toast.error(getClipboardErrorMessage())
    }
  }

  const downloadResults = () => {
    if (!results) return

    const dataStr = JSON.stringify(results, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `netsuite-query-results-${new Date().toISOString().split('T')[0]}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Results downloaded')
  }

  const formatResults = (data: any) => {
    if (!data) return null

    if (Array.isArray(data)) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Table className="w-4 h-4" />
              <span className="font-medium">{data.length} rows returned</span>
              {executionTime && (
                <Badge variant="outline" className="text-xs">
                  {executionTime}ms
                </Badge>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={downloadResults}
              className="flex items-center space-x-1"
            >
              <Download className="w-4 h-4" />
              <span>Download JSON</span>
            </Button>
          </div>

          {data.length > 0 && (
            <div className="overflow-x-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-muted">
                  <tr>
                    {Object.keys(data[0]).map((key) => (
                      <th
                        key={key}
                        className="px-4 py-2 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                      >
                        {key}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.slice(0, 100).map((row: any, index: number) => (
                    <tr key={index} className="hover:bg-muted">
                      {Object.values(row).map((value: any, cellIndex: number) => (
                        <td
                          key={cellIndex}
                          className="px-4 py-2 text-sm text-foreground max-w-xs truncate"
                          title={String(value)}
                        >
                          {value !== null && value !== undefined ? String(value) : '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.length > 100 && (
                <div className="px-4 py-2 bg-muted text-sm text-muted-foreground text-center">
                  Showing first 100 rows of {data.length} total results
                </div>
              )}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2">
          <FileText className="w-4 h-4" />
          <span className="font-medium">Query Result</span>
          {executionTime && (
            <Badge variant="outline" className="text-xs">
              {executionTime}ms
            </Badge>
          )}
        </div>
        <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <div className="flex-1 overflow-auto bg-muted p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-white border border-border rounded-lg shadow-sm">
            <div className="px-6 py-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                  <Database className="w-5 h-5 text-[#0074C7]" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-foreground">NetSuite Query Tool</h1>
                  <p className="text-sm text-muted-foreground">Execute SuiteQL queries directly against your NetSuite data</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-4 gap-6">
            {/* Sample Queries Sidebar */}
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <Code className="w-5 h-5" />
                    <span>Sample Queries</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {sampleQueries.map((sample, index) => (
                    <div key={index} className="border rounded-lg p-3 hover:bg-muted cursor-pointer">
                      <h4 className="font-medium text-sm text-foreground mb-1">{sample.name}</h4>
                      <p className="text-xs text-muted-foreground mb-2">{sample.description}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadSampleQuery(sample.query)}
                        className="w-full text-xs"
                      >
                        Load Query
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Query Input */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center space-x-2">
                      <Code className="w-5 h-5" />
                      <span>SuiteQL Query</span>
                    </CardTitle>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyToClipboard(query)}
                        disabled={!query}
                      >
                        <Copy className="w-4 h-4 mr-1" />
                        Copy
                      </Button>
                      <Button
                        onClick={executeQuery}
                        disabled={loading || !query.trim()}
                        className="bg-[#0074C7] hover:bg-[#081D40]"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Executing...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Execute Query
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter your SuiteQL query here..."
                    className="min-h-[200px] font-mono text-sm"
                    disabled={loading}
                  />
                  <div className="mt-2 text-xs text-muted-foreground">
                    Enter a valid SuiteQL query. Use LIMIT to control result size for better performance.
                  </div>
                </CardContent>
              </Card>

              {/* Error Display */}
              {error && (
                <Alert className="border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
                  <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                  <AlertDescription className="text-red-800">
                    <strong>Query Error:</strong> {error}
                  </AlertDescription>
                </Alert>
              )}

              {/* Results Display */}
              {results && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center space-x-2">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <span>Query Results</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {formatResults(results)}
                  </CardContent>
                </Card>
              )}

              {/* No Results State */}
              {!loading && !error && !results && (
                <Card>
                  <CardContent className="text-center py-12">
                    <Database className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-foreground mb-2">Ready to Execute</h3>
                    <p className="text-muted-foreground">
                      Enter a SuiteQL query above and click "Execute Query" to see results
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 