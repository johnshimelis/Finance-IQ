import DataFetchExample from '../components/DataFetchExample';

export default function ExamplePage() {
  return (
    <main className="min-h-screen p-8 bg-muted">
      <h1 className="text-2xl font-bold text-center mb-8">Server Action Example</h1>
      <DataFetchExample />
    </main>
  );
}