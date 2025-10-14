"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Navbar from "@/components/navbar2";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";
import { LoadingScreen } from "@/components/ui/loading";

// Global state to track if authentication has been checked
let authChecked = false;
let authPromise: Promise<boolean> | null = null;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(!authChecked);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Helper function to extract public key and board type from URL
  const extractBoardInfo = (
    path: string
  ): { publicKey: string | null; isPublic: boolean } => {
    // Match patterns like /dashboard/board/public/[publicKey] or /dashboard/board/private/[publicKey]
    const publicMatch = path.match(/\/dashboard\/board\/public\/([^\/]+)/);
    const privateMatch = path.match(/\/dashboard\/board\/private\/([^\/]+)/);

    if (publicMatch) {
      return { publicKey: publicMatch[1], isPublic: true };
    }
    if (privateMatch) {
      return { publicKey: privateMatch[1], isPublic: false };
    }
    return { publicKey: null, isPublic: false };
  };

  useEffect(() => {
    // Check if this is a public board route - if so, skip auth check entirely
    const { publicKey, isPublic } = extractBoardInfo(pathname);
    if (isPublic && publicKey) {
      console.log("🌐 Public board route detected, skipping auth check");
      setIsLoading(false);
      return;
    }

    // If auth has already been checked, don't show loading
    if (authChecked) {
      setIsLoading(false);
      return;
    }

    // If there's already an auth check in progress, wait for it
    if (authPromise) {
      authPromise.then((success) => {
        if (success) {
          setIsLoading(false);
        } else {
          setError("Authentication failed");
          setIsLoading(false);
        }
      });
      return;
    }

    // Start new auth check
    authPromise = checkProfileStatus();
    authPromise.then((success) => {
      if (success) {
        authChecked = true;
        setIsLoading(false);
      } else {
        setError("Authentication failed");
        setIsLoading(false);
      }
    });

    async function checkProfileStatus(): Promise<boolean> {
      try {
        // Check if this is a public board route - if so, allow it to proceed without auth
        const { publicKey, isPublic } = extractBoardInfo(pathname);
        if (isPublic && publicKey) {
          console.log(
            "🌐 Public board route detected, allowing without authentication"
          );
          return true; // Allow public board routes to proceed
        }

        // Fetch profile status from API
        const response = await fetch("/api/user-profile/status");

        // If not authenticated, redirect to login
        if (response.status === 401) {
          const redirectUrl = publicKey
            ? `/log-in?publicKey=${publicKey}&isPublic=${isPublic}`
            : "/log-in";
          window.location.href = redirectUrl;
          return false;
        }

        const data = await response.json();

        // If not authenticated, redirect to login
        if (!data.authenticated) {
          const redirectUrl = publicKey
            ? `/log-in?publicKey=${publicKey}&isPublic=${isPublic}`
            : "/log-in";
          router.push(redirectUrl);
          return false;
        }

        // If setup is required, redirect to onboarding
        if (data.setupRequired) {
          router.push("/onboarding?setup=required");
          return false;
        }

        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push("/onboarding");
          return false;
        }

        return true;
      } catch (err) {
        console.error("Error checking profile status:", err);
        setError("Failed to load dashboard. Please try again.");
        return false;
      }
    }
  }, [router]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Check if this is a public board route
  const { publicKey, isPublic } = extractBoardInfo(pathname);
  const isPublicBoardRoute = isPublic && publicKey;

  if (isPublicBoardRoute) {
    // For public board routes, render without navbar and NetSuite bar
    return <main className="flex-1">{children}</main>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <NetSuiteExpirationBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <style jsx global>{`
        :root {
          --navbar-height: 56px; /* h-14 = 3.5rem = 56px */
        }
      `}</style>
    </div>
  );
}
