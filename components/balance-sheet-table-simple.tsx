"use client"

import { formatCurrency } from '@/lib/utils'
import { useState } from 'react'
import { ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline'

/* ═════════ TYPES ═════════ */

interface BalanceSheetTableProps {
  data?:     { 
    items: any[]
    previousMonthItems?: any[]
    accounts?: any[]
  }
  loading?:  boolean
  error?:    string | null
  className?: string
}
interface Row {
  id: string
  label: string
  level: number
  accountType?: string
  amount?: string
  isSubheader?: boolean
  isTotal?: boolean
  isNetTotal?: boolean
  section?: string
  parentId?: string | null
}

type Bucket = { section: 'Assets' | 'Liabilities' | 'Equity'; sub: string; abbrev: string; notation: '+' | '-' }

/* ═════════ STATIC MAP ═════════ */
const MAP: Record<string, Bucket> = {
  Bank:         { section: 'Assets',      sub: 'Current Assets',       abbrev: 'CASH', notation: '+' },
  AcctRec:      { section: 'Assets',      sub: 'Current Assets',       abbrev: 'AR',   notation: '-' },
  OthCurrAsset: { section: 'Assets',      sub: 'Current Assets',       abbrev: 'OCA',  notation: '+' },
  UBR:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'UBR',  notation: '+' },
  INV:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'INV',  notation: '+' },
  WIP:          { section: 'Assets',      sub: 'Current Assets',       abbrev: 'WIP',  notation: '+' },
  FixedAsset:   { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'FA',   notation: '+' },
  IA:           { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'IA',   notation: '+' },
  ONCA:         { section: 'Assets',      sub: 'Non-current Assets',   abbrev: 'ONCA', notation: '+' },

  AcctPay:      { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'AP',   notation: '-' },
  CC:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'CC',   notation: '-' },
  STD:          { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'STD',  notation: '-' },
  TL:           { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'TL',   notation: '-' },
  DeferRevenue: { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'DR',   notation: '-' },
  OthCurrLiab:  { section: 'Liabilities', sub: 'Current Liabilities',  abbrev: 'OCL',  notation: '-' },

  LTD:          { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'LTD',  notation: '-' },
  DTAX:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'DTAX', notation: '-' },
  ONCL:         { section: 'Liabilities', sub: 'Non-current Liabilities',abbrev: 'ONCL', notation: '-' },    

  Equity:       { section: 'Equity',      sub: 'Equity',               abbrev: 'OEQ',  notation: '-' },
}
const fallback = (t: string): Bucket => ({ section: 'Equity', sub: 'Equity', abbrev: t, notation: '-' })

// types to exclude entirely
const EXCLUDE_TYPES = ['COGS']

/* ═════════ COMPONENT ═════════ */
export default function BalanceSheetTableSimple({ data, loading, error, className = '' }: BalanceSheetTableProps) {
  const rows = data?.items ? buildRows(data.items, data.accounts) : []
  
  // By default, collapse all sections except main headers
  const initialExpandedSections = rows.reduce((acc, row) => {
    // Only main section headers should be expanded by default
    if (row.id.startsWith('sec-') || row.isTotal || row.isNetTotal) {
      acc[row.id] = true;
    } else {
      acc[row.id] = false;
    }
    return acc;
  }, {} as Record<string, boolean>);
  
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(initialExpandedSections)
  
  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }))
  }
  
  const isRowVisible = (row: Row) => {
    // Always show headers and totals
    if (row.isSubheader && !row.parentId) return true;
    if (row.isTotal && !row.parentId) return true;
    if (row.isNetTotal) return true;
    
    // For parent items, check if they're expanded
    if (row.isSubheader && row.parentId) {
      return !!expandedSections[row.parentId];
    }
    
    // For child items, check if their parent is expanded
    if (row.parentId) {
      return !!expandedSections[row.parentId];
    }
    
    // Default to visible
    return true;
  }

  return (
    <div className={`rounded-lg border bg-white ${className}`}>  
      <div className="px-6 py-4 border-b">
        <h2 className="text-lg font-semibold">BALANCE SHEET</h2>
      </div>

      {loading ? (
        <div className="p-6 text-center">Loading…</div>
      ) : error ? (
        <div className="p-6 text-center text-red-600 dark:text-red-400">{error}</div>
      ) : (
        <table className="w-full text-sm text-foreground">
          <thead className="bg-secondary font-medium">
            <tr>
              <th className="px-6 py-3 text-left">Account</th>
              <th className="px-6 py-3 text-right">Type</th>
              <th className="px-6 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.filter(isRowVisible).map(r => (
              <tr
                key={r.id}
                className={[
                  r.isSubheader && 'bg-secondary font-semibold',
                  r.isTotal     && 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 font-semibold',
                  r.isNetTotal  && 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 font-semibold',
                ].filter(Boolean).join(' ')}>
                <td className={`px-6 py-2 ${r.level ? 'pl-' + (6 + r.level * 2) : ''}`}>
                  {r.isSubheader && r.level > 0 && (
                    <button 
                      onClick={() => toggleSection(r.id)} 
                      className="mr-2 inline-flex items-center focus:outline-none"
                    >
                      {expandedSections[r.id] ? 
                        <ChevronDownIcon className="h-4 w-4" /> : 
                        <ChevronRightIcon className="h-4 w-4" />
                      }
                    </button>
                  )}
                  {r.label}
                </td>
                <td className="px-6 py-2 text-right">{r.accountType || ''}</td>
                <td className="px-6 py-2 text-right font-mono">{r.amount || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>          
  )
}

function buildRows(items: any[], accounts?: any[]): Row[] {
  // Filter to just balance sheet items
  const balanceSheetItems = items.filter(i => i.statement === 'Balance Sheet' && !EXCLUDE_TYPES.includes(i.account_type));

  // include Net Income and Retained Earnings as equity
  const ni = items.find(x => x.statement === 'Net Income')
  if (ni) {
    balanceSheetItems.push({ ...ni, account_type: 'NI_SUM', account_name: 'Net Income', account_number: ni.account_number })
    // Add Net Income a second time with a different account type
    balanceSheetItems.push({ ...ni, account_type: 'NI_SUM2', account_name: 'Net Income (Income Statement)', account_number: ni.account_number })
  }
  
  const re = items.find(x => x.statement === 'Retained Earnings')
  if (re) {
    balanceSheetItems.push({ ...re, account_type: 'RE_SUM', account_name: 'Retained Earnings', account_number: re.account_number })
  }
  
  // Group accounts by type and organize by section
  const assets = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return MAP[type]?.section === 'Assets' || (item.account_number && item.account_number.toString().startsWith('1'));
  });
  
  const liabilities = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return MAP[type]?.section === 'Liabilities' || (item.account_number && item.account_number.toString().startsWith('2'));
  });
  
  const equity = balanceSheetItems.filter(item => {
    const type = item.account_type;
    return MAP[type]?.section === 'Equity' || 
           type === 'NI_SUM' || 
           type === 'NI_SUM2' || 
           type === 'RE_SUM' || 
           (item.account_number && item.account_number.toString().startsWith('3'));
  });
  
  // Helper to get a friendly name for account types
  const getTypeName = (type: string): string => {
    switch(type) {
      case 'Bank': return 'Cash';
      case 'AcctRec': return 'Accounts Receivable';
      case 'OthCurrAsset': return 'Other Current Assets';
      case 'FixedAsset': return 'Fixed Assets';
      case 'INV': return 'Inventory';
      case 'WIP': return 'Work In Progress';
      case 'AcctPay': return 'Accounts Payable';
      case 'CC': return 'Credit Cards';
      case 'OthCurrLiab': return 'Other Current Liabilities';
      case 'LTD': return 'Long Term Debt';
      case 'ONCL': return 'Other Non-Current Liabilities';
      case 'NI_SUM': return 'Net Income';
      case 'NI_SUM2': return 'Net Income (Income Statement)';
      case 'RE_SUM': return 'Retained Earnings';
      default: return MAP[type]?.abbrev || type;
    }
  };
  
  // Helper to group accounts by type
  const groupByType = (items: any[]): Record<string, any[]> => {
    const result: Record<string, any[]> = {};
    
    items.forEach(item => {
      const type = item.account_type;
      if (!result[type]) {
        result[type] = [];
      }
      result[type].push(item);
    });
    
    return result;
  };
  
  // Start building rows
  const rows: Row[] = [];
  
  // Assets section
  rows.push({ id: 'sec-assets', label: 'ASSETS', isSubheader: true, level: 0 });
  
  // Current Assets
  const currentAssets = assets.filter(item => {
    const type = item.account_type;
    return MAP[type]?.sub === 'Current Assets' || 
           (item.account_number && item.account_number >= 1000 && item.account_number < 2000);
  });
  
  const currentAssetsId = 'current-assets-section';
  rows.push({ 
    id: currentAssetsId, 
    label: 'Current Assets', 
    isSubheader: true, 
    level: 1 
  });
  
  // Group current assets by type and add each group
  const currentAssetsByType = groupByType(currentAssets);
  
  Object.entries(currentAssetsByType).forEach(([type, accounts]) => {
    const typeName = getTypeName(type);
    const typeTotal = accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
    const typeId = `current-assets-${type}`;
    
    // Add type header (Cash, Inventory, etc.)
    rows.push({
      id: typeId,
      label: typeName,
      accountType: type,
      amount: formatCurrency(typeTotal, 'USD'),
      isSubheader: true,
      level: 2,
      parentId: currentAssetsId
    });
    
    // Add all individual accounts of this type
    accounts.forEach((account, idx) => {
      rows.push({
        id: `${typeId}-account-${idx}`,
        label: account.account_name,
        accountType: account.account_type,
        amount: formatCurrency(parseFloat(account.balance), 'USD'),
        level: 3,
        parentId: typeId
      });
    });
  });
  
  // Current Assets Total
  const currentAssetsTotal = currentAssets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  rows.push({
    id: 'current-assets-total',
    label: 'Total Current Assets',
    amount: formatCurrency(currentAssetsTotal, 'USD'),
    isTotal: true,
    level: 1
  });
  
  // Non-Current Assets
  const nonCurrentAssets = assets.filter(item => {
    const type = item.account_type;
    return MAP[type]?.sub === 'Non-current Assets' || 
           (item.account_number && item.account_number >= 2000 && item.account_number < 3000);
  });
  
  if (nonCurrentAssets.length > 0) {
    const nonCurrentAssetsId = 'non-current-assets-section';
    rows.push({ 
      id: nonCurrentAssetsId, 
      label: 'Non-Current Assets', 
      isSubheader: true, 
      level: 1 
    });
    
    // Group non-current assets by type and add each group
    const nonCurrentAssetsByType = groupByType(nonCurrentAssets);
    
    Object.entries(nonCurrentAssetsByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
      const typeId = `non-current-assets-${type}`;
      
      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, 'USD'),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentAssetsId
      });
      
      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), 'USD'),
          level: 3,
          parentId: typeId
        });
      });
    });
    
    // Non-Current Assets Total
    const nonCurrentAssetsTotal = nonCurrentAssets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
    rows.push({
      id: 'non-current-assets-total',
      label: 'Total Non-Current Assets',
      amount: formatCurrency(nonCurrentAssetsTotal, 'USD'),
      isTotal: true,
      level: 1
    });
  }
  
  // Total Assets
  const assetsTotal = assets.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  rows.push({
    id: 'assets-total',
    label: 'TOTAL ASSETS',
    amount: formatCurrency(assetsTotal, 'USD'),
    isTotal: true,
    level: 0
  });
  
  // Liabilities section
  rows.push({ id: 'sec-liabilities', label: 'LIABILITIES', isSubheader: true, level: 0 });
  
  // Current Liabilities
  const currentLiabilities = liabilities.filter(item => {
    const type = item.account_type;
    return MAP[type]?.sub === 'Current Liabilities' || 
           (item.account_number && item.account_number >= 3000 && item.account_number < 4000);
  });
  
  if (currentLiabilities.length > 0) {
    const currentLiabilitiesId = 'current-liabilities-section';
    rows.push({ 
      id: currentLiabilitiesId, 
      label: 'Current Liabilities', 
      isSubheader: true, 
      level: 1 
    });
    
    // Group current liabilities by type and add each group
    const currentLiabilitiesByType = groupByType(currentLiabilities);
    
    Object.entries(currentLiabilitiesByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
      const typeId = `current-liabilities-${type}`;
      
      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, 'USD'),
        isSubheader: true,
        level: 2,
        parentId: currentLiabilitiesId
      });
      
      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), 'USD'),
          level: 3,
          parentId: typeId
        });
      });
    });
    
    // Current Liabilities Total
    const currentLiabilitiesTotal = currentLiabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
    rows.push({
      id: 'current-liabilities-total',
      label: 'Total Current Liabilities',
      amount: formatCurrency(currentLiabilitiesTotal, 'USD'),
      isTotal: true,
      level: 1
    });
  }
  
  // Non-Current Liabilities
  const nonCurrentLiabilities = liabilities.filter(item => {
    const type = item.account_type;
    return MAP[type]?.sub === 'Non-current Liabilities' || 
           (item.account_number && item.account_number >= 4000 && item.account_number < 5000);
  });
  
  if (nonCurrentLiabilities.length > 0) {
    const nonCurrentLiabilitiesId = 'non-current-liabilities-section';
    rows.push({ 
      id: nonCurrentLiabilitiesId, 
      label: 'Non-Current Liabilities', 
      isSubheader: true, 
      level: 1 
    });
    
    // Group non-current liabilities by type and add each group
    const nonCurrentLiabilitiesByType = groupByType(nonCurrentLiabilities);
    
    Object.entries(nonCurrentLiabilitiesByType).forEach(([type, accounts]) => {
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
      const typeId = `non-current-liabilities-${type}`;
      
      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, 'USD'),
        isSubheader: true,
        level: 2,
        parentId: nonCurrentLiabilitiesId
      });
      
      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), 'USD'),
          level: 3,
          parentId: typeId
        });
      });
    });
    
    // Non-Current Liabilities Total
    const nonCurrentLiabilitiesTotal = nonCurrentLiabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
    rows.push({
      id: 'non-current-liabilities-total',
      label: 'Total Non-Current Liabilities',
      amount: formatCurrency(nonCurrentLiabilitiesTotal, 'USD'),
      isTotal: true,
      level: 1
    });
  }
  
  // Total Liabilities
  const liabilitiesTotal = liabilities.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  rows.push({
    id: 'liabilities-total',
    label: 'TOTAL LIABILITIES',
    amount: formatCurrency(liabilitiesTotal, 'USD'),
    isTotal: true,
    level: 0
  });
  
  // Equity section
  rows.push({ id: 'sec-equity', label: 'EQUITY', isSubheader: true, level: 0 });
  
  if (equity.length > 0) {
    const equityId = 'equity-section';
    rows.push({ 
      id: equityId, 
      label: 'Equity', 
      isSubheader: true, 
      level: 1 
    });
    
    // Group equity by type and add each group
    const equityByType = groupByType(equity);
    
    // Sort equity types in proper order
    const sortedEquityTypes = Object.keys(equityByType).sort((a, b) => {
      // First Retained Earnings
      if (a === 'RE_SUM') return -1;
      if (b === 'RE_SUM') return 1;
      // Then Net Income
      if (a === 'NI_SUM') return -1;
      if (b === 'NI_SUM') return 1;
      // Then Net Income (Duplicate)
      if (a === 'NI_SUM2') return -1;
      if (b === 'NI_SUM2') return 1;
      // Rest alphabetical
      return a.localeCompare(b);
    });
    
    // Add each equity type in sorted order
    sortedEquityTypes.forEach(type => {
      const accounts = equityByType[type];
      const typeName = getTypeName(type);
      const typeTotal = accounts.reduce((sum, account) => sum + parseFloat(account.balance), 0);
      const typeId = `equity-${type}`;
      
      // Add type header
      rows.push({
        id: typeId,
        label: typeName,
        accountType: type,
        amount: formatCurrency(typeTotal, 'USD'),
        isSubheader: true,
        level: 2,
        parentId: equityId
      });
      
      // Add all individual accounts of this type
      accounts.forEach((account, idx) => {
        rows.push({
          id: `${typeId}-account-${idx}`,
          label: account.account_name,
          accountType: account.account_type,
          amount: formatCurrency(parseFloat(account.balance), 'USD'),
          level: 3,
          parentId: typeId
        });
      });
    });
  }
  
  // Total Equity
  const equityTotal = equity.reduce((sum, item) => sum + parseFloat(item.balance), 0);
  rows.push({
    id: 'equity-total',
    label: 'TOTAL EQUITY',
    amount: formatCurrency(equityTotal, 'USD'),
    isTotal: true,
    level: 0
  });
  
  return rows;
} 