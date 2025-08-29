'use client';

import { useDateContext } from '@/app/context/DateContext';
import { Button } from '@/components/ui/button';

export function DateContextTest() {
  const { 
    year, 
    month, 
    viewMode, 
    activeQuarter,
    setYear, 
    setMonth, 
    setViewMode, 
    setActiveQuarter 
  } = useDateContext();

  const handleTestChange = () => {
    console.log('DateContextTest: Changing date to April 2025');
    setYear('2025');
    setMonth('04');
  };

  return (
    <div className="p-4 border border-gray-300 rounded-lg bg-white">
      <h3 className="font-semibold mb-2">DateContext Test</h3>
      <div className="text-sm space-y-1">
        <p>Year: {year}</p>
        <p>Month: {month}</p>
        <p>View Mode: {viewMode}</p>
        <p>Active Quarter: {activeQuarter}</p>
      </div>
      <Button onClick={handleTestChange} className="mt-2">
        Test Change to April 2025
      </Button>
    </div>
  );
}
