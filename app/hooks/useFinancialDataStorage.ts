import { useState } from 'react';
import { toast } from 'sonner';
import { storeFinancialData, StoreFinancialDataParams } from '@/app/lib/actions/financial-data';

export type UseFinancialDataStorageReturn = {
  storeData: (params: Omit<StoreFinancialDataParams, 'userId' | 'instanceId'>) => Promise<void>;
  isStoring: boolean;
  error: string | null;
  lastStoredData: any | null;
};

export function useFinancialDataStorage(userId: string, instanceId?: string): UseFinancialDataStorageReturn {
  const [isStoring, setIsStoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastStoredData, setLastStoredData] = useState<any | null>(null);

  const storeData = async (params: Omit<StoreFinancialDataParams, 'userId' | 'instanceId'>) => {
    setIsStoring(true);
    setError(null);

    try {
      const result = await storeFinancialData({
        userId,
        instanceId,
        ...params
      });

      if (result.success) {
        setLastStoredData(result.data);
        toast.success(result.message);
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred while storing data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsStoring(false);           
    }
  };

  return {
    storeData,
    isStoring,
    error,
    lastStoredData
  };
} 