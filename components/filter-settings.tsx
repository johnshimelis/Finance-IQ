'use client'
import React, { useState } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

// Predefined classification data grouped by NetSuite Type
const classificationData: Record<string, Array<{
  name: string;
  abbreviation: string;
  description: string;
  isDefault: boolean;
}>> = {
  "Income": [
    { name: "Income", abbreviation: "INC", description: "Income from sales of products or services.", isDefault: true },
    { name: "Sales", abbreviation: "SAL", description: "Revenue from sales.", isDefault: false }
  ],
  "Cost of Goods Sold": [
    { name: "Cost of Goods Sold", abbreviation: "COGS", description: "Direct costs attributable to production.", isDefault: true },
    { name: "COGS Depreciation", abbreviation: "CDEP", description: "Depreciation of production assets.", isDefault: false }
  ],
  "Expense": [
    { name: "Operating Expenses", abbreviation: "OPEX", description: "Costs related to business operations.", isDefault: true },
    { name: "General Depreciation", abbreviation: "EDEP", description: "Depreciation expense.", isDefault: false },
    { name: "Amortisation", abbreviation: "AMT", description: "Amortisation of intangible assets.", isDefault: false }
  ],
  "Other Income": [
    { name: "Interest Income", abbreviation: "IINC", description: "Interest earned.", isDefault: true },
    { name: "Other Income", abbreviation: "OINC", description: "Miscellaneous income.", isDefault: false }
  ],
  "Other Expense": [
    { name: "Interest Expense", abbreviation: "IEXP", description: "Interest paid.", isDefault: true },
    { name: "Other Expenses", abbreviation: "OEXP", description: "Miscellaneous expenses.", isDefault: false }
  ],
  "Equity": [
    { name: "Equity", abbreviation: "EQT", description: "Owner's equity.", isDefault: true },
    { name: "Retained Earnings (Plug)", abbreviation: "RE", description: "Plug for balancing.", isDefault: false }
  ]
};

export default function ClassificationSettings() {
  // Default abbreviations per type
  const [defaults, setDefaults] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(classificationData).map(([type, items]) => [
        type,
        items.find(i => i.isDefault)?.abbreviation || items[0].abbreviation
      ])
    )
  );

  // Collapsed state per section - all collapsed by default
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(
    Object.keys(classificationData).reduce((acc, type) => {
      acc[type] = true; // Set to true to collapse by default
      return acc;
    }, {} as Record<string, boolean>)
  );

  const toggleSection = (type: string) => setCollapsed(prev => ({ ...prev, [type]: !prev[type] }));
  const setDefault = (type: string, abbr: string) => setDefaults(prev => ({ ...prev, [type]: abbr }));

  return (
    <div className="p-4 bg-white min-h-screen">
      <h2 className="text-xl font-bold text-foreground mb-4">Classification Settings</h2>
      <p className="text-sm text-muted-foreground mb-4">Configure default classifications for account types. Each account type can have multiple classifications, but only one default.</p>
      
      <div className="space-y-2">
        {Object.entries(classificationData).map(([type, items]) => (
          <div key={type} className="border border-border rounded-md shadow-sm">
            <button
              onClick={() => toggleSection(type)}
              className="w-full flex items-center justify-between px-4 py-3 bg-muted hover:bg-secondary transition-colors duration-150"
            >
              <div className="flex items-center">
                {collapsed[type] ? 
                  <ChevronRightIcon className="w-5 h-5 mr-2 text-indigo-500" /> : 
                  <ChevronDownIcon className="w-5 h-5 mr-2 text-indigo-500" />   
                }
                <span className="text-base font-semibold text-foreground">{type}</span>
              </div>
              <span className="text-sm text-indigo-600 font-medium">{collapsed[type] ? 'Expand' : 'Collapse'}</span>
            </button>
            {!collapsed[type] && (
              <div className="p-2 bg-white">
                <table className="w-full table-auto text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium text-foreground border-b">Name</th>
                      <th className="px-3 py-2 text-left font-medium text-foreground border-b">Abbrev.</th>
                      <th className="px-3 py-2 text-left font-medium text-foreground border-b">Default</th>
                      <th className="px-3 py-2 border-b"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(item => (
                      <tr key={item.abbreviation} className="border-b border-gray-100 hover:bg-muted transition-colors duration-150">
                        <td className="px-3 py-2 text-foreground">{item.name}</td>
                        <td className="px-3 py-2 text-foreground font-medium">{item.abbreviation}</td>
                        <td className="px-3 py-2">
                          {defaults[type] === item.abbreviation ? (
                            <span className="inline-block px-2 py-1 text-xs font-medium text-green-800 dark:text-green-300 bg-green-100 rounded-md">Default</span>
                          ) : (
                            <button 
                              onClick={() => setDefault(type, item.abbreviation)} 
                              className="text-indigo-600 text-sm hover:text-indigo-800 hover:underline transition-colors duration-150"
                            >
                              Set Default
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {defaults[type] !== item.abbreviation && (
                            <button 
                              onClick={() => setDefault(type, item.abbreviation)} 
                              className="px-3 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50"
                            >
                              Reassign
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}