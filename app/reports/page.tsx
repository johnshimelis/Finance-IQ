import Navbar from '@/components/navbar2'

export default function ReportsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-bold mb-4">Reports</h1>
        <p>View your financial reports here.</p>
      </main>
    </div>
  )
} 