'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar2';
import { LoadingScreen } from '@/components/ui/loading';
import Sidebar, { DashboardView } from '@/components/sidebar';
import UnifiedDashboardSection from '@/app/dashboard/componenets/UnifiedDashboardSection';
import Accounts from '@/app/dashboard/componenets/accounts';
import Subsidiaries from '@/app/dashboard/componenets/subsidiaries';
import Locations from '@/app/dashboard/componenets/locations';
import Departments from '@/app/dashboard/componenets/departments';
import Classes from '@/app/dashboard/componenets/classes';
import Placeholder from '@/app/dashboard/componenets/placeholder';
import KPIDashboard from '@/app/dashboard/componenets/kpi-dashboard';
import Financials from '@/app/dashboard/componenets/financials';
import Profitability from '@/app/components/profitability';
import { ClipboardList } from 'lucide-react';
import AccountReclassification from '@/components/AccountReclassification';
import FinancialDashboard from '@/components/financial-dashboard';
import CashFlowOverall from '../componenets/cash-flow-overall';
import BlurryFeature from '@/app/components/blurryFeature';
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext';

export default function TablesPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<DashboardView>('kpi');
  const router = useRouter();
  
  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();
  
  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === 'demo-instance';

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        // Fetch profile status from API
        const response = await fetch('/api/user-profile/status');
        
        // If not authenticated, redirect to login
        if (response.status === 401) {
          router.push('/log-in');
          return;
        }

        const data = await response.json();
        
        // If not authenticated, redirect to login
        if (!data.authenticated) {
          router.push('/log-in');
          return;
        }
        
        // If setup is required, redirect to onboarding
        if (data.setupRequired) {
          router.push('/onboarding?setup=required');
          return;
        }
        
        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push('/onboarding');
          return;
        }
        
        setIsLoading(false);
      } catch (err) {
        console.error('Error checking profile status:', err);
        setError('Failed to load dashboard. Please try again.');
        setIsLoading(false);
      }
    };
    
    checkProfileStatus();
  }, [router]);

  // Monitor selectedInstance changes to update demo mode
  useEffect(() => {
    if (selectedInstance) {
      console.log('Selected instance changed:', selectedInstance.id);
      // The isDemoMode will automatically update since it's derived from selectedInstance
      // You can add any additional logic here if needed when instance changes
    }
  }, [selectedInstance]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button 
            onClick={() => window.location.reload()}
                          className="mt-4 bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
      {/* <Sidebar onViewChange={setActiveView} activeView={activeView} /> */}
        <main className="flex-1 overflow-auto bg-muted p-6">
          {isLoading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0074C7] mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading tables...</p>
              </div>
            </div>
          ) : (
            <BlurryFeature 
              message="Add netsuite company to use finacial tables feature"
              subMessage="Connect your NetSuite account to access the full financial tables functionality"
              className={isDemoMode ? "hidden" : ""}
            >
              <UnifiedDashboardSection />
            </BlurryFeature>
          )}
        </main>
      </div>
    </div>
  );
} 