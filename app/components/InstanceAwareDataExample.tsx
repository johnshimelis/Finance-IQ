'use client'

import { useEffect } from 'react'
import { useInstanceAwareDataFetchOAuth2WithStorage } from '@/app/hooks/useInstanceAwareDataFetchWithStorage'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'

interface Account {
  id: string
  acctnumber: string
  accountsearchdisplaynamecopy: string
  parent?: string
  parent_account?: string
  currency?: string
  currency_name?: string
  issummary: boolean
  isinactive: boolean
  accttype: string
}

export default function InstanceAwareDataExample() {
  const { selectedInstance } = useNetSuiteInstance()
  
  const {
    data: accounts,
    loading,
    error,
    fetchData,
    isUsingCache,
    clearCache
  } = useInstanceAwareDataFetchOAuth2WithStorage<Account[]>({
    dataType: 'accounts',
    cacheEnabled: true,
    cacheExpiryMinutes: 30,
    autoRefreshOnInstanceChange: true
  })

  // Fetch accounts when component mounts or instance changes
  useEffect(() => {
    if (selectedInstance?.id) {
      fetchData({
        url: '/services/rest/query/v1/suiteql',
        method: 'POST',
        body: {
          q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id LIMIT 50"
        }
      })
    }
  }, [selectedInstance?.id, fetchData])

  if (!selectedInstance) {
    return (
      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
        <p className="text-yellow-800 dark:text-yellow-300">No NetSuite instance selected</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Instance Information */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">
          Current Instance
        </h3>
        <div className="text-sm text-blue-800 dark:text-blue-300">
          <p><strong>Company:</strong> {selectedInstance.netsuite_company}</p>
          <p><strong>Role:</strong> {selectedInstance.netsuite_role}</p>
          <p><strong>Entity:</strong> {selectedInstance.netsuite_entity}</p>
          <p><strong>Instance ID:</strong> {selectedInstance.id}</p>
        </div>
      </div>

      {/* Data Status */}
      <div className="bg-muted border border-border rounded-md p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-foreground">
            Accounts Data
          </h3>
          <div className="flex space-x-2">
            <button
              onClick={() => fetchData({
                url: '/services/rest/query/v1/suiteql',
                method: 'POST',
                body: {
                  q: "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id LIMIT 50"
                }
              })}
              disabled={loading}
              className="px-3 py-1 bg-blue-50 dark:bg-blue-900/200 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
            <button
              onClick={clearCache}
              className="px-3 py-1 bg-red-50 dark:bg-red-900/200 text-white rounded text-sm hover:bg-red-600"
            >
              Clear Cache
            </button>
          </div>
        </div>
        
        <div className="text-sm text-muted-foreground space-y-1">
          <p><strong>Status:</strong> {loading ? 'Loading...' : error ? 'Error' : 'Ready'}</p>
          <p><strong>Cache:</strong> {isUsingCache ? 'Using cached data' : 'Fresh data'}</p>
          <p><strong>Count:</strong> {accounts?.length || 0} accounts</p>
          {error && <p className="text-red-600 dark:text-red-400"><strong>Error:</strong> {error}</p>}
        </div>
      </div>

      {/* Data Display */}
      {accounts && accounts.length > 0 && (
        <div className="bg-white border border-border rounded-md p-4">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Account List (Instance-Specific)
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-muted">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Account Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Account Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {accounts.slice(0, 10).map((account) => (
                  <tr key={account.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">
                      {account.acctnumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                      {account.accountsearchdisplaynamecopy}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                      {account.accttype}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        account.isinactive 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-green-100 text-green-800 dark:text-green-300'
                      }`}>
                        {account.isinactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {accounts.length > 10 && (
            <p className="text-sm text-muted-foreground mt-2">
              Showing 10 of {accounts.length} accounts
            </p>
          )}
        </div>
      )}

      {/* Instructions */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md p-4">
        <h3 className="text-lg font-semibold text-green-900 mb-2">
          How Instance-Aware Data Works
        </h3>
        <ul className="text-sm text-green-800 dark:text-green-300 space-y-1">
          <li>• Data is automatically fetched for the selected NetSuite instance</li>
          <li>• When you switch instances via the navbar dropdown, data refreshes automatically</li>
          <li>• Data is cached per instance to improve performance</li>
          <li>• Each instance maintains its own separate data cache</li>
          <li>• Cache is cleared when switching instances to ensure fresh data</li>
        </ul>
      </div>
    </div>
  )
} 