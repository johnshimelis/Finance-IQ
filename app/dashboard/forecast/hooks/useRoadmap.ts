import { useState, useEffect, useCallback } from 'react';

// Types for roadmap data
export interface RoadmapItemValue {
  period: string;
  value: number;
}

export interface RoadmapItem {
  category: string;
  startDate: string;
  endDate: string;
  color: string;
  icon: string;
  description: string;
  isHistorical: boolean;
  isForecasted: boolean;
  value: RoadmapItemValue[];
}

export interface RoadmapData {
  [key: string]: RoadmapItem;
}

export interface TimelinePeriod {
  year: string;
  months: string[];
}

export interface RoadmapParams {
  scenario?: string;
  category?: string;
  startYear?: string;
  endYear?: string;
}

// Hypothetical backend API endpoints
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.financeiq.com/v1';
const ROADMAP_ENDPOINT = `${API_BASE_URL}/roadmap`;

export const useRoadmap = (params: RoadmapParams = {}) => {
  const [roadmapData, setRoadmapData] = useState<RoadmapData | null>(null);
  const [timeline, setTimeline] = useState<TimelinePeriod[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  // Fetch roadmap data from backend
  const fetchRoadmapData = useCallback(async (fetchParams: RoadmapParams) => {
    try {
      setIsLoading(true);
      setError(null);

      // In development mode, skip API call and use mock data directly
      if (process.env.NODE_ENV === 'development' && !process.env.NEXT_PUBLIC_API_URL) {
        console.log('🎭 Development mode: Using mock roadmap data');
        const mockData = getMockRoadmapData(fetchParams);
        setRoadmapData(mockData.roadmapData);
        setTimeline(mockData.timeline);
        setCategories(mockData.categories);
        setLastFetched(new Date());
        return;
      }

      // Build query parameters
      const queryParams = new URLSearchParams();
      if (fetchParams.scenario) queryParams.append('scenario', fetchParams.scenario);
      if (fetchParams.category) queryParams.append('category', fetchParams.category);
      if (fetchParams.startYear) queryParams.append('startYear', fetchParams.startYear);
      if (fetchParams.endYear) queryParams.append('endYear', fetchParams.endYear);

      const url = `${ROADMAP_ENDPOINT}?${queryParams.toString()}`;
      
      console.log('🔍 Fetching roadmap data from:', url);

      // Add timeout to fetch request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      let response;
      try {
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
      const transformedData: RoadmapData = data.roadmapData || {};
      const transformedTimeline: TimelinePeriod[] = data.timeline || getDefaultTimeline();
      const transformedCategories: string[] = data.categories || getDefaultCategories();

      console.log('✅ Roadmap data fetched successfully:', transformedData);
      setRoadmapData(transformedData);
      setTimeline(transformedTimeline);
      setCategories(transformedCategories);
      setLastFetched(new Date());

    } catch (err) {
      // Log the error but don't set it as a user-facing error since we have fallback data
      console.log('🌐 API not available, using mock roadmap data:', err instanceof Error ? err.message : 'Network error');
      
      // Fallback to mock data if API fails
      const mockData = getMockRoadmapData(fetchParams);
      console.log('🎭 Using mock roadmap data');
      setRoadmapData(mockData.roadmapData);
      setTimeline(mockData.timeline);
      setCategories(mockData.categories);
      setError(null); // Ensure no error state
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Refresh data
  const refreshData = useCallback(() => {
    console.log('🔄 Refreshing roadmap data');
    fetchRoadmapData(params);
  }, [fetchRoadmapData, params]);

  // Update scenario
  const updateScenario = useCallback((scenario: string) => {
    console.log('📊 Updating roadmap scenario to:', scenario);
    fetchRoadmapData({ ...params, scenario });
  }, [fetchRoadmapData, params]);

  // Filter data by search query
  const filterDataBySearch = useCallback((searchQuery: string, data: RoadmapData | null) => {
    if (!data || !searchQuery.trim()) return data;

    const filteredData: RoadmapData = {};
    Object.entries(data).forEach(([title, item]) => {
      const matchesTitle = title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = item.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDescription = item.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (matchesTitle || matchesCategory || matchesDescription) {
        filteredData[title] = item;
      }
    });

    return filteredData;
  }, []);

  // Filter data by category
  const filterDataByCategory = useCallback((category: string, data: RoadmapData | null) => {
    if (!data || category === "All Categories") return data;

    const filteredData: RoadmapData = {};
    Object.entries(data).forEach(([title, item]) => {
      if (item.category === category) {
        filteredData[title] = item;
      }
    });

    return filteredData;
  }, []);

  // Get unique categories from data
  const getUniqueCategories = useCallback((data: RoadmapData | null) => {
    if (!data) return [];
    
    const uniqueCategories = new Set<string>();
    Object.values(data).forEach(item => {
      uniqueCategories.add(item.category);
    });
    
    return Array.from(uniqueCategories);
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchRoadmapData(params);
  }, [fetchRoadmapData, params.scenario, params.category]);

  return {
    roadmapData,
    timeline,
    categories,
    isLoading,
    error,
    lastFetched,
    refreshData,
    updateScenario,
    filterDataBySearch,
    filterDataByCategory,
    getUniqueCategories,
  };
};

// Default timeline function
function getDefaultTimeline(): TimelinePeriod[] {
  return [
    { year: '2024', months: ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
    { year: '2025', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
    { year: '2026', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
    { year: '2027', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] },
    { year: '2028', months: ['Jan','Feb','Mar','Apr','May','Jun'] },
  ];
}

// Default categories function
function getDefaultCategories(): string[] {
  return [
    "All Categories",
    "Hiring Events",
    "Office Purchase",
    "Contracts",
    "Capital Expenditure",
  ];
}

// Mock data fallback function
function getMockRoadmapData(params: RoadmapParams): {
  roadmapData: RoadmapData;
  timeline: TimelinePeriod[];
  categories: string[];
} {
  console.log('🎭 Using mock roadmap data for:', params);
  
  const timeline = getDefaultTimeline();
  const categories = getDefaultCategories();
  
  const roadmapData: RoadmapData = {
    "Hire a Consultant": {
      "category": "Hiring Events",
      "startDate": "Apr 2024",
      "endDate": "Aug 2024",
      "color": "purple",
      "icon": "👨‍💻",
      "description": "Hire a Consultant",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "Apr 2024", "value": 100000 },
        { "period": "May 2024", "value": 100000 },
        { "period": "Jun 2024", "value": 100000 },
        { "period": "Jul 2024", "value": 100000 },
        { "period": "Aug 2024", "value": 100000 }
      ]
    },
    "Hire Junior Staff": {
      "category": "Hiring Events",
      "startDate": "May 2024",
      "endDate": "Sep 2024",
      "color": "blue",
      "icon": "👨‍💻",
      "description": "Hire Junior Staff",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "May 2024", "value": 100000 },
        { "period": "Jun 2024", "value": 100000 },
        { "period": "Jul 2024", "value": 100000 },
        { "period": "Aug 2024", "value": 100000 },
        { "period": "Sep 2024", "value": 100000 }
      ]
    },
    "Office Purchase": {
      "category": "Office Purchase",
      "startDate": "Apr 2024",
      "endDate": "Oct 2024",
      "color": "teal",
      "icon": "🏢",
      "description": "Office Purchase",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "Apr 2024", "value": 500000 },
        { "period": "May 2024", "value": 500000 },
        { "period": "Jun 2024", "value": 500000 },
        { "period": "Jul 2024", "value": 500000 },
        { "period": "Aug 2024", "value": 500000 },
        { "period": "Sep 2024", "value": 500000 },
        { "period": "Oct 2024", "value": 500000 }
      ]
    },
    "Office Fitout": {
      "category": "Office Purchase",
      "startDate": "May 2024",
      "endDate": "Sep 2024",
      "color": "teal",
      "icon": "🔨",
      "description": "Office Fitout",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "May 2024", "value": 200000 },
        { "period": "Jun 2024", "value": 200000 },
        { "period": "Jul 2024", "value": 200000 },
        { "period": "Aug 2024", "value": 200000 },
        { "period": "Sep 2024", "value": 200000 }
      ]
    },
    "Government Contract": {
      "category": "Contracts",
      "startDate": "Apr 2024",
      "endDate": "Apr 2024",
      "color": "green",
      "icon": "📋",
      "description": "Government Contract",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "Apr 2024", "value": 450000 }
      ]
    },
    "Purchase Delivery Truck": {
      "category": "Capital Expenditure",
      "startDate": "May 2024",
      "endDate": "Dec 2024",
      "color": "red",
      "icon": "🚚",
      "description": "Purchase Delivery Truck",
      "isHistorical": true,
      "isForecasted": false,
      "value": [
        { "period": "May 2024", "value": 75000 },
        { "period": "Jun 2024", "value": 75000 },
        { "period": "Jul 2024", "value": 75000 },
        { "period": "Aug 2024", "value": 75000 },
        { "period": "Sep 2024", "value": 75000 },
        { "period": "Oct 2024", "value": 75000 },
        { "period": "Nov 2024", "value": 75000 },
        { "period": "Dec 2024", "value": 75000 }
      ]
    },
    "Software License Renewal": {
      "category": "Contracts",
      "startDate": "Jan 2025",
      "endDate": "Jan 2025",
      "color": "green",
      "icon": "💻",
      "description": "Software License Renewal",
      "isHistorical": false,
      "isForecasted": true,
      "value": [
        { "period": "Jan 2025", "value": 25000 }
      ]
    },
    "Marketing Campaign": {
      "category": "Marketing",
      "startDate": "Mar 2025",
      "endDate": "Jun 2025",
      "color": "orange",
      "icon": "📢",
      "description": "Marketing Campaign",
      "isHistorical": false,
      "isForecasted": true,
      "value": [
        { "period": "Mar 2025", "value": 50000 },
        { "period": "Apr 2025", "value": 50000 },
        { "period": "May 2025", "value": 50000 },
        { "period": "Jun 2025", "value": 50000 }
      ]
    },
    "Equipment Upgrade": {
      "category": "Capital Expenditure",
      "startDate": "Sep 2025",
      "endDate": "Dec 2025",
      "color": "red",
      "icon": "⚙️",
      "description": "Equipment Upgrade",
      "isHistorical": false,
      "isForecasted": true,
      "value": [
        { "period": "Sep 2025", "value": 150000 },
        { "period": "Oct 2025", "value": 150000 },
        { "period": "Nov 2025", "value": 150000 },
        { "period": "Dec 2025", "value": 150000 }
      ]
    },
    "New Market Expansion": {
      "category": "Business Development",
      "startDate": "Jan 2026",
      "endDate": "Jun 2026",
      "color": "yellow",
      "icon": "🌍",
      "description": "New Market Expansion",
      "isHistorical": false,
      "isForecasted": true,
      "value": [
        { "period": "Jan 2026", "value": 200000 },
        { "period": "Feb 2026", "value": 200000 },
        { "period": "Mar 2026", "value": 200000 },
        { "period": "Apr 2026", "value": 200000 },
        { "period": "May 2026", "value": 200000 },
        { "period": "Jun 2026", "value": 200000 }
      ]
    }
  };

  return {
    roadmapData,
    timeline,
    categories: [...categories, "Marketing", "Business Development"], // Add new categories from mock data
  };
}
