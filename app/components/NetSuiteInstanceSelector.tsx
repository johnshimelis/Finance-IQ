'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Building2, Check, Plus } from 'lucide-react'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'
import { useRouter } from 'next/navigation'

export default function NetSuiteInstanceSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { instances, selectedInstance, loading, selectInstance } = useNetSuiteInstance()
  const router = useRouter()

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const toggleDropdown = () => {
    setIsOpen(!isOpen)
  }

  const handleInstanceSelect = (instance: any) => {
    selectInstance(instance)
    setIsOpen(false)
  }

  const handleCreateNewInstance = () => {
    setIsOpen(false)
    router.push('/post-onboarding')
  }

  // Don't render if no instances or loading
  if (loading || instances.length === 0) {
    return null
  }

  // Format display name for instance
  const getInstanceDisplayName = (instance: any) => {
    const companyName = instance.netsuite_company || 'Unknown Company'
    const roleName = instance.netsuite_role || 'Unknown Role'
    
    // Extract company name from account ID if it looks like TD2968907 format
    const formattedCompany = companyName.length > 10 
      ? `${companyName.substring(0, 8)}...` 
      : companyName
    
    return `${formattedCompany} (${roleName})`
  }

  const getShortInstanceName = (instance: any) => {
    const companyName = instance.netsuite_company || 'Unknown'
    return companyName.length > 12 
      ? `${companyName.substring(0, 12)}...` 
      : companyName
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Instance Selector Button */}
      <button
        onClick={toggleDropdown}
        className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-white hover:bg-[#0074C7]/20 transition-colors border border-gray-600 bg-[#081D40] min-w-[160px] justify-between"
        aria-label="Select NetSuite Instance"
      >
        <div className="flex items-center space-x-2">
          <Building2 className="h-4 w-4 text-[#59C1E8]" />
          <span className="text-left">
            {selectedInstance ? getShortInstanceName(selectedInstance) : 'Select Instance'}
          </span>
        </div>
        <ChevronDown 
          className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`} 
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full min-w-[240px] bg-[#081D40] rounded-md shadow-lg border border-gray-600 z-[999999999] py-1">
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide border-b border-gray-600">
            NetSuite Instances
          </div>
          
          {instances.map((instance) => (
            <button
              key={instance.id}
              onClick={() => handleInstanceSelect(instance)}
              className="w-full px-3 py-2 text-left hover:bg-[#0074C7]/20 focus:bg-[#0074C7]/20 focus:outline-none transition-colors text-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-medium text-white">
                    {instance.netsuite_company || 'Unknown Company'}
                    {instance.id === 'demo-instance' && (
                      <span className="ml-2 text-xs bg-[#FFC615] text-black px-2 py-1 rounded">DEMO</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-300">
                    Role: {instance.netsuite_role || 'Unknown Role'}
                  </div>
                </div>
                {selectedInstance?.id === instance.id && (
                  <Check className="h-4 w-4 text-[#FFC615]" />
                )}
              </div>
            </button>
          ))}
          
          {instances.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              No NetSuite instances found
            </div>
          )}
          
          {/* Create New Instance Option */}
          {instances.length > 0 && (
            <div className="border-t border-gray-600 mt-1 pt-1">
              <button
                onClick={handleCreateNewInstance}
                className="w-full px-3 py-2 text-left hover:bg-[#0074C7]/20 focus:bg-[#0074C7]/20 focus:outline-none transition-colors text-sm"
              >
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-[#FFC615]" />
                  <span className="font-medium text-[#FFC615]">
                    Manage NetSuite Instances
                  </span>
                </div>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
} 