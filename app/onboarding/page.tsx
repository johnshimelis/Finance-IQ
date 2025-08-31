"use client"
import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import FinalForm from "@/app/(auth)/sign-up/final-form";
import OnboardingSetupChecker from "@/components/onboarding-setup-checker";

export default function OnboardingPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const checkProfileStatus = async () => {
      try {
        // Fetch profile status from the API
        const response = await fetch('/api/user-profile/status');
        
        if (!response.ok) {
          // If response is 401 Unauthorized, redirect to login
          if (response.status === 401) {
            router.push('/log-in');
            return;
          }
          
          // Handle other error statuses
          const errorData = await response.json();
          setError(errorData.error || 'Failed to check profile status');
          setIsLoading(false);
          return;
        }
        
        const data = await response.json();
        
        // If user is not authenticated, redirect to login
        if (!data.authenticated) {
          router.push('/log-in');
          return;
        }
        
        // Set the user's email
        if (data.email) {
          setUserEmail(data.email);
        }
        
        // Check if SQL setup is required
        if (data.setupRequired) {
          setSetupRequired(true);
          setError(data.error || 'Database setup required');
        }
        
        // Don't redirect immediately if profile is complete
        // Let the user go through the onboarding flow and handle redirect at the end
        // This ensures the complete flow: login -> onboarding -> redirect to intended page
        
        // Otherwise stay on onboarding page
        setIsLoading(false);
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to check profile status. Please try again.");
        setIsLoading(false);
      }
    };
    
    checkProfileStatus();
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Pass the user email to the FinalForm component
  return (
    <>
      <Suspense fallback={null}>
        <OnboardingSetupChecker 
          setSetupRequired={setSetupRequired} 
          setError={setError} 
        />
      </Suspense>
      
      {(setupRequired || error) && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 mb-4 rounded">
          <p>{error || "The userData table doesn't exist. Please run the SQL setup script first."}</p>
        </div>
      )}
      <FinalForm initialEmail={userEmail} />
    </>
  );
} 