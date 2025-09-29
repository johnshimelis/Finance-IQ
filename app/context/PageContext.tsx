"use client"

import { createContext, useContext, useState, ReactNode } from 'react'

interface PageContextType {
  pageName: string
  setPageName: (name: string) => void
  clearPageName: () => void
}

const PageContext = createContext<PageContextType | undefined>(undefined)

export function PageProvider({ children }: { children: ReactNode }) {
  const [pageName, setPageName] = useState('')

  const clearPageName = () => {
    setPageName('')
  }

  return (
    <PageContext.Provider value={{ pageName, setPageName, clearPageName }}>
      {children}
    </PageContext.Provider>
  )
}

export function usePageName() {
  const context = useContext(PageContext)
  if (context === undefined) {
    throw new Error('usePageName must be used within a PageProvider')
  }
  return context
}