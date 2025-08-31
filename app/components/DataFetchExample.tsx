'use client';

import { useState } from 'react';
import { getData } from '../actions/getData';
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext';


interface ApiResponse {
  title: string;
  body: string;
  userId: number;
  id: number;
}

export default function DataFetchExample() {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { selectedInstance } = useNetSuiteInstance()
  const handleFetchData = async () => {
    setLoading(true);
    setError(null);

    const result = await getData<ApiResponse>({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
    });

    setLoading(false);

    if (result.error) {
      setError(result.error);
    } else {
      setData(result.data);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-xl shadow-md">
      <h2 className="text-xl font-bold mb-4">Data Fetch Example</h2>
      
      <button
        onClick={handleFetchData}
        disabled={loading}
        className="px-4 py-2 bg-blue-50 dark:bg-blue-900/200 text-white rounded hover:bg-blue-600 disabled:opacity-50"
      >
        {loading ? 'Loading...' : 'Fetch Data'}
      </button>

      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 rounded">
          Error: {error}
        </div>
      )}

      {data && (
        <div className="mt-4">
          <h3 className="font-semibold text-lg">{data.title}</h3>
          <p className="mt-2 text-muted-foreground">{data.body}</p>
          <div className="mt-2 text-sm text-muted-foreground">
            User ID: {data.userId}, Post ID: {data.id}
          </div>
        </div>
      )}
    </div>
  );
}