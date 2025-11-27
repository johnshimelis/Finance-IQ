"use client";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { login } from "../actions";
import { useState, useEffect, Suspense } from "react";
import { Loader2, Linkedin, Twitter, Mail, ArrowRight, ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";

// Separate component for search params logic
function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const searchParams = useSearchParams();

  // Get redirect parameter from URL or localStorage
  const [redirectTo, setRedirectTo] = useState<string>("/onboarding");

  useEffect(() => {
    // Check for redirect in URL params first, then localStorage
    const urlRedirect = searchParams.get("redirect");
    const publicKey = searchParams.get("publicKey");
    const isPublic = searchParams.get("isPublic");
    const storedRedirect =
      typeof window !== "undefined"
        ? localStorage.getItem("redirectAfterLogin")
        : null;

    if (urlRedirect) {
      setRedirectTo(urlRedirect);
    } else if (publicKey) {
      // If publicKey is provided, fetch the actual board ID and construct the internal URL
      const currentPath = window.location.pathname;
      if (currentPath.includes("/log-in")) {
        fetchBoardId(publicKey, isPublic === "true");
      }
    } else if (storedRedirect) {
      setRedirectTo(storedRedirect);
    }
  }, [searchParams]);

  const fetchBoardId = async (publicKey: string, isPublic: boolean) => {
    try {
      const response = await fetch(
        `/api/boards/lookup?publicKey=${publicKey}&isPublic=${isPublic}`
      );
      const result = await response.json();

      if (result.success && result.data) {
        // Redirect to the internal board URL using the actual board ID
        const redirectUrl = result.data.useDemoInstance
          ? `/dashboard/board/${result.data.boardId}?demo=true`
          : `/dashboard/board/${result.data.boardId}`;
        setRedirectTo(redirectUrl);
      } else {
        // Fallback to the original public/private URL if lookup fails
        const boardType = isPublic ? "public" : "private";
        setRedirectTo(`/dashboard/board/${boardType}/${publicKey}`);
      }
    } catch (error) {
      // Fallback to the original public/private URL if lookup fails
      const boardType = isPublic ? "public" : "private";
      setRedirectTo(`/dashboard/board/${boardType}/${publicKey}`);
    }
  };

  const handleLogin = async (formData: FormData) => {
    setError(null);
    setIsSubmitting(true);

    // Add the redirect parameter to the form data
    formData.append("redirect", redirectTo);

    const result = await login(formData);

    if (result?.error) {
      setError(result.error);
      setIsSubmitting(false);
    } else {
      // Login successful - the redirect will be handled by the auth action
      // Don't set isSubmitting to false here as the page will redirect
    }
  };

  return (
    <>
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <form className="space-y-4" action={handleLogin}>
        <Input
          name="email"
          type="email"
          placeholder="Email Address"
          className="border-border rounded-md p-3 h-12 w-full"
          disabled={isSubmitting}
          required
        />

        <PasswordInput
          name="password"
          placeholder="Password"
          className="border-border rounded-md p-3 h-12 w-full"
          disabled={isSubmitting}
          required
        />

        <div className="flex items-center justify-end">
          <Link
            href="/forgot-password"
            className="text-sm text-[#3788d8] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isSubmitting ? "Logging In..." : "Log In"}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t">
        <div className="text-center space-y-3">
          <p className="text-muted-foreground text-sm">
            Don't have an account?
          </p>
          <p className="text-foreground text-sm">
            We're onboarding new users gradually. Join our waiting list to get early access!
          </p>
          <Link href="/waitlist">
            <button
              type="button"
              className="w-full bg-white border-2 border-[#3788d8] text-[#3788d8] hover:bg-[#3788d8] hover:text-white font-medium py-3 px-4 rounded-md transition-colors flex items-center justify-center gap-2"
            >
              Join Waiting List
              <ArrowRight className="h-4 w-4" />
            </button>
          </Link>
        </div>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Back to Home Link */}
      <div className="w-full py-4 px-4">
        <div className="container mx-auto">
          <Link href="/" className="inline-flex items-center gap-2 bg-white border-2 border-[#3788d8] text-[#3788d8] hover:bg-[#3788d8] hover:text-white font-medium py-3 px-4 rounded-md transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to Home Page
          </Link>
        </div>
      </div>

      {/* White top section */}
      <div className="mb-20" />
      <div className="bg-white pt-10 overflow-y-visible pb-64 flex justify-center">
        {/* <Image src="/fathom-logo.svg" alt="Fathom" width={200} height={40} className="mx-auto" /> */}
      </div>

      {/* Navy blue bottom section - controlled height */}
      <div className="bg-[#101d41] relative overflow-y-visible min-h-[500px]">
        {/* Main Form Card - positioned to overlap both sections */}
        <div className="bg-white w-full max-w-[650px] p-6 md:p-8 rounded-md shadow-md relative z-10 mx-4 md:mx-auto -mt-72">
          <div className="text-center mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-[#101d41] mb-2">
              Log In to Your Account
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Welcome back to FinanceIQ
            </p>
          </div>

          <Suspense
            fallback={
              <div className="text-center space-y-6">
                <div className="flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
                <p className="text-foreground">Loading...</p>
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>

        {/* Hero-style Footer Section for Login - Compact Version */}
        <footer className="relative overflow-hidden mt-8 py-12">
          {/* Background */}
          <div className="absolute inset-0 bg-[#101d41]"></div>

          <div className="relative z-10 container mx-auto px-6">
            <div className="flex flex-col lg:flex-row items-center justify-between">
              {/* Left Content */}
              <div className="lg:w-1/2 text-white mb-8 lg:mb-0">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-medium text-white/80 mb-4">
                  <div className="w-1.5 h-1.5 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                  SECURE ACCESS
                </div>

                {/* Main Heading */}
                <h2 className="text-2xl lg:text-3xl font-bold leading-tight mb-4">
                  Welcome back to{" "}
                  <span className="text-yellow-400">FinanceIQ</span> — Your
                  Financial Intelligence Platform
                </h2>

                {/* Description */}
                <p className="text-sm lg:text-base text-white/80 mb-6 leading-relaxed">
                  Access your financial dashboards, reports, and AI-powered
                  insights. Your data is secure and always up-to-date.
                </p>

                {/* Feature List */}
                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                      <svg
                        className="w-2 h-2 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <span className="text-white/90 font-medium text-sm">
                      Real-time financial data
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                      <svg
                        className="w-2 h-2 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <span className="text-white/90 font-medium text-sm">
                      AI-powered insights
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                      <svg
                        className="w-2 h-2 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <span className="text-white/90 font-medium text-sm">
                      Professional reports
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Content - Dashboard Mockups */}
              <div className="lg:w-1/2 relative">
                <div className="relative max-w-lg mx-auto">
                  {/* Main Dashboard Card - Cash Flow */}
                  <div className="bg-card rounded-lg shadow-xl p-4 transform rotate-2 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-green-50 dark:bg-green-900/200 rounded-full"></div>
                      <span className="font-semibold text-foreground text-sm">
                        Cash Flow Analysis
                      </span>
                    </div>
                    <div className="relative w-full h-24 overflow-hidden rounded">
                      <Image
                        src="/modular-dashboard.png"
                        alt="Cash Flow Chart"
                        fill
                        className="object-cover object-center"
                        sizes="300px"
                      />
                    </div>
                  </div>

                  {/* Secondary Cards */}
                  <div className="absolute -top-2 -right-2 bg-white rounded shadow-lg p-3 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-1.5 h-1.5 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                      <span className="text-xs font-semibold text-foreground">
                        Balance Sheet
                      </span>
                    </div>
                    <div className="relative h-12 w-16 overflow-hidden rounded">
                      <Image
                        src="/report-1.png"
                        alt="Balance Sheet"
                        fill
                        className="object-cover object-center"
                        sizes="64px"
                      />
                    </div>
                  </div>

                  <div className="absolute -bottom-4 -left-2 bg-white rounded shadow-lg p-3 transform rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-1.5 h-1.5 bg-yellow-50 dark:bg-yellow-900/200 rounded-full"></div>
                      <span className="text-xs font-semibold text-foreground">
                        Income Statement
                      </span>
                    </div>
                    <div className="relative h-12 w-16 overflow-hidden rounded">
                      <Image
                        src="/report-2.png"
                        alt="Income Statement"
                        fill
                        className="object-cover object-center"
                        sizes="64px"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
