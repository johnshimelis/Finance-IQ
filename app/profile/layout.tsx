import Navbar from '@/components/navbar2'
import NetSuiteExpirationBar from '@/components/netsuite-expiration-bar'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Profile | FinanceIQ',
  description: 'Manage your profile information',
}

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <NetSuiteExpirationBar />
      <Navbar />
      <main className="flex-1 bg-gradient-to-br from-gray-50 to-white">
        {children}
      </main>
    </div>
  )
} 