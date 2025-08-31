// src/components/AccountReclassification.tsx
'use client'

import { useState, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext';

interface MappingRow {
  Name: string
  NetSuiteType: string
  Default?: string
}

interface TypeRow {
  netSuiteType: string
  defaultName: string
  currentName: string
  options: string[]
}

// ── Inline your sheet's 33 rows ──────────────────────────────
export const acctClassData: MappingRow[] = [
  { Name: 'Income',               NetSuiteType: 'Income',               Default: '*' },
  { Name: 'Cost of Goods Sold',   NetSuiteType: 'Cost of Goods Sold',   Default: '*' },
  { Name: 'COGS Depreciation',    NetSuiteType: 'Cost of Goods Sold'         },
  { Name: 'Operating Expenses',   NetSuiteType: 'Expense',              Default: '*' },
  { Name: 'General Depreciation', NetSuiteType: 'Expense'                   },
  { Name: 'Amortisation',         NetSuiteType: 'Expense'                   },
  { Name: 'Interest Income',      NetSuiteType: 'Other Income'              },
  { Name: 'Other Income',         NetSuiteType: 'Other Income',         Default: '*' },
  { Name: 'Interest Expenses',    NetSuiteType: 'Other Expense'             },
  { Name: 'Tax Expenses',         NetSuiteType: 'Other Expense'             },
  { Name: 'Other Expenses',       NetSuiteType: 'Other Expense',       Default: '*' },

  { Name: 'Cash & Equivalents',   NetSuiteType: 'Bank',                Default: '*' },
  { Name: 'Accounts Receivable',  NetSuiteType: 'Accounts Receivable', Default: '*' },
  { Name: 'Inventory',            NetSuiteType: 'Other Current Asset', Default: '*' },
  { Name: 'Work in Progress',     NetSuiteType: 'Other Current Asset'       },
  { Name: 'Fixed Assets',         NetSuiteType: 'Fixed Asset',         Default: '*' },
  { Name: 'Other Non-Current Assets', NetSuiteType: 'Other Asset'             },

  { Name: 'Credit Card',          NetSuiteType: 'Credit Card',         Default: '*' },
  { Name: 'Accounts Payable',     NetSuiteType: 'Accounts Payable',    Default: '*' },
  { Name: 'Short Term Debt',      NetSuiteType: 'Short Term Debt',     Default: '*' },
  { Name: 'Tax Liability',        NetSuiteType: 'Tax Liability',       Default: '*' },
  { Name: 'Deferred Revenue',     NetSuiteType: 'Deferred Revenue',    Default: '*' },
  { Name: 'Other Current Liabilities', NetSuiteType: 'Other Current Liabilities', Default: '*' },

  { Name: 'Long Term Debt',       NetSuiteType: 'Long Term Debt',      Default: '*' },
  { Name: 'Deferred Taxes',       NetSuiteType: 'Deferred Taxes'           },
  { Name: 'Other Non-Current Liabilities', NetSuiteType: 'Other Non-Current Liabilities' },

  { Name: 'Other Equity',         NetSuiteType: 'Equity',              Default: '*' },
  { Name: 'Dividends',            NetSuiteType: 'Equity'                   },
  { Name: 'Retained Earnings',    NetSuiteType: 'Equity'                   },
  { Name: 'Net Income',           NetSuiteType: 'Equity'                   },
]

// Also export a helper function to get a reclassified account type
export function getReclassifiedType(netSuiteType: string): string {
  const classification = acctClassData.find(item => item.NetSuiteType === netSuiteType)
  return classification ? classification.Name : netSuiteType
}

export default function AccountReclassification() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [data, setData] = useState<TypeRow[]>([])
  const { selectedInstance } = useNetSuiteInstance()
  // Build one row per NetSuiteType
  const typeRows: TypeRow[] = useMemo(() => {
    const byType: Record<string, MappingRow[]> = {}
    acctClassData.forEach(r => {
      (byType[r.NetSuiteType] ||= []).push(r)
    })
    return Object.entries(byType).map(([type, rows]) => {
      const df = rows.find(r => r.Default === '*') || rows[0]
      return {
        netSuiteType: type,
        defaultName: df.Name,
        currentName: df.Name,
        options: rows.map(r => r.Name),
      }
    })
  }, [])

  // call on mount and when instance changes
  useEffect(() => { 
    console.log('AccountReclassification: selectedInstance changed to:', selectedInstance?.id)
    
  const fetchData = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/account-classifications')
      if (res.ok) {
        const saved = await res.json()
        // Create a lookup map from the saved preferences
        const lookup: Record<string, string> = {}
        saved.forEach((item: any) => {
          if (item.currentName && item.currentName !== item.Name) {
            lookup[item.NetSuiteType] = item.currentName
          }
        })
        
        setData(
          typeRows.map(r => ({
            ...r,
            currentName: lookup[r.netSuiteType] || r.defaultName
          }))
        )
      } else {
        // bootstrap defaults
        const defaultData = typeRows.map(r => ({
          NetSuiteType: r.netSuiteType,
          currentName: r.defaultName
        }))
        
        await fetch('/api/account-classifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(defaultData),
        })
        setData(typeRows)
      }
    } catch (err) {
      console.error(err)
      toast.error('Failed to load classifications')
      setData(typeRows)
    } finally {
      setIsLoading(false)
    }
  }

    if (selectedInstance) { 
      console.log('AccountReclassification: Fetching data for instance:', selectedInstance.id)
      fetchData() 
    } 
  }, [selectedInstance, typeRows])

  // handle a change & then re-fetch to reflect saved data
  const handleChange = async (type: string, newName: string) => {
    try {
      setIsSaving(true)
      // Only save if the value is different from default
      const row = typeRows.find(r => r.netSuiteType === type)
      if (!row) return

      const res = await fetch(`/api/account-classifications/${encodeURIComponent(type)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          currentName: newName === row.defaultName ? null : newName 
        }),
      })
      
      if (!res.ok) {
        throw new Error('Failed to save')   
      }
      
      toast.success('Saved')
      
      // Update the data directly instead of re-fetching
      setData(prevData => 
        prevData.map(item => 
          item.netSuiteType === type 
            ? { ...item, currentName: newName }
            : item
        )
      )
    } catch (err) {
      console.error(err)
      toast.error('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6 bg-card rounded-lg shadow">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6 bg-card rounded-lg shadow">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-2xl font-semibold">Account Classification</h2>
        <FeedbackButton 
          feedbackType="component"
          targetId="account-mapping-settings-feature"
          targetName="Account mapping settings feature"
          variant="outline"
          size="sm"
          iconOnly
        />
      </div>
      <table className="min-w-full text-sm">
        <thead className="bg-secondary">
          <tr>
            <th className="px-4 py-2 text-left">NetSuite Type</th>
            <th className="px-4 py-2 text-left">Default</th>
            <th className="px-4 py-2 text-left">Reclassify To</th>
            <th className="px-4 py-2 text-left">Reclassified Code</th>
          </tr>
        </thead>
        <tbody>
          {data.map(r => (
            <tr key={r.netSuiteType} className="border-t">
              <td className="px-4 py-2">{r.netSuiteType}</td>
              <td className="px-4 py-2 text-muted-foreground">{r.defaultName}</td>
              <td className="px-4 py-2">
                <select
                  className={`border rounded px-2 py-1 w-full ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
                  value={r.currentName}
                  onChange={e => handleChange(r.netSuiteType, e.target.value)}
                  disabled={isSaving}
                >
                  {r.options.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </td>
              <td className="px-4 py-2 font-mono text-blue-700">
                {r.currentName === r.defaultName ? r.defaultName : r.currentName}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
