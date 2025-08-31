"use client"

import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface RangeTypeDropdownProps {
  value: 'monthly' | 'quarterly' | 'yearly'
  onValueChange: (value: 'monthly' | 'quarterly' | 'yearly') => void
}

export default function RangeTypeDropdown({ value, onValueChange }: RangeTypeDropdownProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-24 h-6 text-xs border-none bg-transparent p-0 hover:bg-secondary rounded">
        <SelectValue />
      </SelectTrigger>
      <SelectContent 
        className="z-[9999999] relative" 
        style={{ 
          position: 'fixed', 
          zIndex: 9999999, 
          maxHeight: '200px', 
          overflowY: 'auto',
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '6px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
        }}
      >
        <SelectItem value="monthly">Monthly</SelectItem>
        <SelectItem value="quarterly">Quarterly</SelectItem>
        <SelectItem value="yearly">Yearly</SelectItem>
      </SelectContent>
    </Select>
  )
} 