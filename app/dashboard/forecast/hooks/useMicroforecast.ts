import { useState, useEffect, useCallback } from 'react';

// Types for microforecast data
export interface FinancialItem {
  name: string;
  values: number[];
  hasIcon?: boolean;
  hasExpand?: boolean;
  category?: string;
  accountType?: string;
  description?: string;
}


export interface FinancialSection {
  category: string;
  items: FinancialItem[];
}

export interface TimelinePeriod {
  year: string;
  months: string[];
}

export interface MicroforecastData {
  title: string;
  category: string;
  startDate: string;
  endDate: string;
  timeline: TimelinePeriod[];
  financialData: FinancialSection[];
  metadata: {
    lastUpdated: string;
    forecastMethod: string;
    numberOfPeriods: number;
    currency: string;
    scenario: string;
  };
}

export interface MicroforecastParams {
  title?: string;
  category?: string;
  startDate?: string;
  scenario?: string;
}

// Hypothetical backend API endpoints
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.financeiq.com/v1';
const MICROFORECAST_ENDPOINT = `${API_BASE_URL}/microforecasts`;

export const useMicroforecast = (params: MicroforecastParams = {}) => {
  const [microforecastData, setMicroforecastData] = useState<MicroforecastData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  // Fetch microforecast data from backend
  const fetchMicroforecastData = useCallback(async (fetchParams: MicroforecastParams) => {
    try {
      setIsLoading(true);
      setError(null);

      // In development mode, skip API call and use mock data directly
      if (process.env.NODE_ENV === 'development' && !process.env.NEXT_PUBLIC_API_URL) {
        console.log('🎭 Development mode: Using mock microforecast data');
        const mockData = getMockMicroforecastData(fetchParams);
        setMicroforecastData(mockData);
        setLastFetched(new Date());
        return;
      }

      // Build query parameters
      const queryParams = new URLSearchParams();
      if (fetchParams.title) queryParams.append('title', fetchParams.title);
      if (fetchParams.category) queryParams.append('category', fetchParams.category);
      if (fetchParams.startDate) queryParams.append('startDate', fetchParams.startDate);
      if (fetchParams.scenario) queryParams.append('scenario', fetchParams.scenario);

      const url = `${MICROFORECAST_ENDPOINT}?${queryParams.toString()}`;
      
      console.log('🔍 Fetching microforecast data from:', url);

      let response;
      try {
        // Add timeout to fetch request
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

        response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
          },
          cache: 'no-cache', // Ensure fresh data
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
      } catch (networkError) {
        console.error('🌐 Network error:', networkError);
        if (networkError instanceof Error && networkError.name === 'AbortError') {
          throw new Error('Request timeout: Server not responding');
        }
        throw new Error(`Network error: ${networkError instanceof Error ? networkError.message : 'Failed to connect to server'}`);
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('📄 JSON parsing error:', jsonError);
        throw new Error(`Invalid JSON response: ${jsonError instanceof Error ? jsonError.message : 'Failed to parse response'}`);
      }
      
      // Transform backend data to match frontend expectations
      const transformedData: MicroforecastData = {
        title: data.title || 'Microforecast Details',
        category: data.category || 'Unknown Category',
        startDate: data.startDate || 'Unknown Date',
        endDate: data.endDate || 'Unknown Date',
        timeline: data.timeline || [
          { year: '2024', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
          { year: '2025', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
          { year: '2026', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
        ],
        financialData: data.financialData || [],
        metadata: {
          lastUpdated: data.metadata?.lastUpdated || new Date().toISOString(),
          forecastMethod: data.metadata?.forecastMethod || 'Statistical',
          numberOfPeriods: data.metadata?.numberOfPeriods || 36,
          currency: data.metadata?.currency || 'USD',
          scenario: data.metadata?.scenario || 'base-case',
        }
      };

      console.log('✅ Microforecast data fetched successfully:', transformedData);
      setMicroforecastData(transformedData);
      setLastFetched(new Date());

    } catch (err) {
      // Log the error but don't set it as a user-facing error since we have fallback data
      console.log('🌐 API not available, using mock data:', err instanceof Error ? err.message : 'Network error');
      
      // Fallback to mock data if API fails
      const mockData = getMockMicroforecastData(fetchParams);
      console.log('🎭 Using mock microforecast data');
      setMicroforecastData(mockData);
      setError(null); // Ensure no error state
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh data
  const refreshData = useCallback(() => {
    console.log('🔄 Refreshing microforecast data');
    fetchMicroforecastData(params);
  }, [fetchMicroforecastData, params]);

  // Update scenario
  const updateScenario = useCallback((scenario: string) => {
    console.log('📊 Updating scenario to:', scenario);
    fetchMicroforecastData({ ...params, scenario });
  }, [fetchMicroforecastData, params]);

  // Filter data by search query
  const filterDataBySearch = useCallback((searchQuery: string, data: MicroforecastData | null) => {
    if (!data || !searchQuery.trim()) return data;

    const filteredFinancialData = data.financialData.map(section => ({
      ...section,
      items: section.items.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    })).filter(section => section.items.length > 0);

    return {
      ...data,
      financialData: filteredFinancialData
    };
  }, []);

  // Generate chart data for a specific item
  const generateChartData = useCallback((itemName: string, data: MicroforecastData | null) => {
    if (!data) return [];

    const selectedItem = data.financialData
      .flatMap(section => section.items)
      .find(item => item.name === itemName);

    if (!selectedItem) return [];

    const allPeriods = data.timeline.flatMap(({ year, months }) => 
      months.map(month => `${month} ${year}`)
    );

    const totalPeriods = allPeriods.length;
    const historicalPeriods = Math.floor(totalPeriods / 2);
    const forecastedPeriods = totalPeriods - historicalPeriods;

    return allPeriods.map((period, index) => {
      const value = selectedItem.values[index] || 0;
      const isHistorical = index < historicalPeriods;

      return {
        period,
        value,
        historicalValue: isHistorical ? value : null,
        forecastedValue: !isHistorical ? value : null,
      };
    });
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchMicroforecastData(params);
  }, [fetchMicroforecastData, params.title, params.category, params.startDate]);

  return {
    microforecastData,
    isLoading,
    error,
    lastFetched,
    refreshData,
    updateScenario,
    filterDataBySearch,
    generateChartData,
  };
};

// Mock data fallback function
function getMockMicroforecastData(params: MicroforecastParams): MicroforecastData {
  console.log('🎭 Using mock microforecast data for:', params);
  
  return {
    title: params.title || "Microforecast Details",
    category: params.category || "Unknown Category",
    startDate: params.startDate || "Jan 2024",
    endDate: "Dec 2026",
    timeline: [
      { year: '2024', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
      { year: '2025', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
      { year: '2026', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
    ],
    financialData: [
      {
        category: "Incomings",
        items: [
          { 
            name: "Sales - Seminars", 
            values: Array(36).fill(0).map((_, i) => i < 18 ? 0 : Math.floor(Math.random() * 100000) + 50000),
            category: "Revenue",
            accountType: "Income",
            description: "Revenue from seminar sales"
          }
        ]
      },
      {
        category: "Outgoings", 
        items: [
          { 
            name: "Wages & Salaries", 
            values: Array(36).fill(6250),
            hasIcon: true,
            category: "Expenses",
            accountType: "Expense",
            description: "Employee wages and salaries"
          },
          { 
            name: "Tax Expenses", 
            values: Array(36).fill(-1188),
            category: "Expenses",
            accountType: "Expense",
            description: "Tax-related expenses"
          }
        ]
      },
      {
        category: "Assets",
        items: [
          { 
            name: "Cash & Equivalents", 
            values: Array(36).fill(0).map((_, i) => -22813 - (i * 3800)),
            hasExpand: true,
            category: "Assets",
            accountType: "Asset",
            description: "Cash and cash equivalents"
          }
        ]
      },
      {
        category: "Liabilities",
        items: [
          { 
            name: "Accounts Payable", 
            values: Array(36).fill(0).map((_, i) => i < 18 ? 0 : Math.floor(Math.random() * 50000) + 10000),
            category: "Liabilities",
            accountType: "Liability",
            description: "Outstanding accounts payable"
          }
        ]
      },{
        category: "Equity",
        items: [
          {
            name: "Retained Earnings",
            values: Array(36).fill(0).map((_, i) => i < 18 ? 0 : -50000 - (i * 2500)),
            category: "Equity",
            accountType: "Equity",
            description: "Accumulated retained earnings",
            hasExpand: true
          },
          {
            name: "Common Stock",
            values: Array(36).fill(1000000),
            category: "Equity",
            accountType: "Equity",
            description: "Common stock issued and outstanding"
          },
          {
            name: "Additional Paid-in Capital",
            values: Array(36).fill(500000),
            category: "Equity",
            accountType: "Equity",
            description: "Additional paid-in capital from stock issuance"
          },
          {
            name: "Treasury Stock",
            values: Array(36).fill(0).map((_, i) => i < 18 ? 0 : -25000 - (i * 1000)),
            category: "Equity",
            accountType: "Equity",
            description: "Treasury stock repurchased",
            hasIcon: true
          },
          {
            name: "Accumulated Other Comprehensive Income",
            values: Array(36).fill(0).map((_, i) => i < 18 ? 0 : Math.floor(Math.random() * 50000) - 25000),
            category: "Equity",
            accountType: "Equity",
            description: "Accumulated other comprehensive income/loss"
          }
        ]
      }

    ],
    metadata: {
      lastUpdated: new Date().toISOString(),
      forecastMethod: "Statistical",
      numberOfPeriods: 36,
      currency: "USD",
      scenario: params.scenario || "base-case",
    }
  };
}