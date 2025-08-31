import ClientAccountsExample from '../components/ClientAccountsExample';

export default function ClientExamplePage() {
  return (
    <main className="min-h-screen p-8 bg-muted">
      <h1 className="text-2xl font-bold text-center mb-8">Financial Accounts Dashboard</h1>
      <p className="text-center mb-8 max-w-2xl mx-auto text-muted-foreground">
        This dashboard displays financial accounts data fetched from the server using the <code className="bg-secondary px-1 py-0.5 rounded">useDataFetch</code> hook.
      </p>
      <ClientAccountsExample />
    </main>
  );
} 