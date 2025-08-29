import ClientAccountsExample from '../components/ClientAccountsExample';

export default function ClientExamplePage() {
  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <h1 className="text-2xl font-bold text-center mb-8">Financial Accounts Dashboard</h1>
      <p className="text-center mb-8 max-w-2xl mx-auto text-gray-600">
        This dashboard displays financial accounts data fetched from the server using the <code className="bg-gray-100 px-1 py-0.5 rounded">useDataFetch</code> hook.
      </p>
      <ClientAccountsExample />
    </main>
  );
} 