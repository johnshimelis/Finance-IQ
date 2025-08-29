"use client"

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

interface OnboardingSetupCheckerProps {
  setSetupRequired: (required: boolean) => void;
  setError: (error: string | null) => void;
}

export default function OnboardingSetupChecker({ 
  setSetupRequired, 
  setError 
}: OnboardingSetupCheckerProps) {
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check if setup is required from query params
    const setup = searchParams.get('setup');
    if (setup === 'required') {
      setSetupRequired(true);
      setError('Database setup required');
    }
  }, [searchParams, setSetupRequired, setError]);

  // This component doesn't render anything visible
  return null;
} 