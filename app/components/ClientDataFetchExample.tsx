'use client';

import { useEffect } from 'react';
import { useDataFetch } from '../hooks/useDataFetch';
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext';
interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

interface NetSuiteResponse {
  // Define the expected response structure from your NetSuite API
  records?: any[];
  totalResults?: number;
  links?: any[];
  count?: number;
  hasMore?: boolean;
  offset?: number;
  [key: string]: any;
}

export default function ClientDataFetchExample() {
  const { selectedInstance } = useNetSuiteInstance()
  const {   
    data,
    loading,
    error,
    fetchData,
    reset
  } = useDataFetch<any>({
    onSuccess: (data) => {
      console.log('Data fetched successfully:', data);
    },
    onError: (error) => {
      console.error('Error fetching data:', error);
    }
  });

  // Example of auto-fetching on component mount
  // Uncomment to enable
  // useEffect(() => {
  //   fetchData({
  //     url: 'https://jsonplaceholder.typicode.com/posts/1',
  //   });
  // }, [fetchData]);

  const handleFetch = () => {
    fetchData({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
    });
  };

  const handlePostRequest = () => {
    fetchData({
      url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
    });
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-xl shadow-md space-y-4">
      <h2 className="text-xl font-bold">Client Data Fetch Example</h2>
      
      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleFetch}
          disabled={loading}
          className="px-4 py-2 bg-blue-50 dark:bg-blue-900/200 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          GET Request
        </button>
        
        <button
          onClick={handlePostRequest}
          disabled={loading}
          className="px-4 py-2 bg-green-50 dark:bg-green-900/200 text-white rounded hover:bg-green-600 disabled:opacity-50"
        >
          POST Request
        </button>
        
        <button
          onClick={reset}
          className="px-4 py-2 bg-muted0 text-white rounded hover:bg-gray-600"
        >
          Reset
        </button>
      </div>

      {loading && (
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-700 rounded">
          Loading...
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 rounded">
          Error: {error}
        </div>
      )}

      {data && (
        <div className="mt-4 p-4 border rounded">
          <h3 className="font-semibold text-lg">Response Data:</h3>
          <pre className="mt-2 bg-muted p-2 rounded overflow-auto text-xs">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
} 