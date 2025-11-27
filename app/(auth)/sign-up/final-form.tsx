"use client";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import TestimonialBubble from "@/components/TestimonialBubble";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";

export default function FinalForm({
  initialEmail = null,
}: {
  initialEmail?: string | null;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!termsAccepted) {
      setError("You must accept the terms of service to continue");
      return;
    }

    if (!firstName || !lastName || !companyName) {
      setError("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);

    try {
      // Use our API endpoint to update the user data
      const response = await fetch("/api/user-data", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName,
          lastName,
          companyName,
          phone,
          referralCode,
          termsAccepted,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      // Redirect to dashboard on success
      // Check if there's a stored redirect path from before login
      const storedRedirect = localStorage.getItem("redirectAfterLogin");

      if (storedRedirect) {
        // Clear the stored redirect and go to the intended destination
        localStorage.removeItem("redirectAfterLogin");
        router.push(storedRedirect);
      } else {
        // No stored redirect, go to post-onboarding as usual
        router.push("/post-onboarding");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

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
              Complete Your Profile
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Set up your account to start your 14-day trial
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {initialEmail && (
              <div className="mb-4">
                <p className="text-muted-foreground">
                  Email: <span className="font-medium">{initialEmail}</span>
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="text"
                placeholder="First Name *"
                className="border-border rounded-md p-3 h-12"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <Input
                type="text"
                placeholder="Last Name *"
                className="border-border rounded-md p-3 h-12"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <Input
              type="text"
              placeholder="Company Name *"
              className="border-border rounded-md p-3 h-12 w-full"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={isSubmitting}
              required
            />

            <Input
              type="tel"
              placeholder="Phone"
              className="border-border rounded-md p-3 h-12 w-full"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              type="text"
              placeholder="Referral Code (Optional)"
              className="border-border rounded-md p-3 h-12 w-full"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              disabled={isSubmitting}
            />

            <div className="flex items-center space-x-2 mt-4">
              <Checkbox
                id="terms"
                className="rounded-sm data-[state=checked]:bg-[#3788d8] data-[state=checked]:border-[#3788d8]"
                checked={termsAccepted}
                onCheckedChange={(checked) =>
                  setTermsAccepted(checked === true)
                }
                disabled={isSubmitting}
                required
              />
              <label
                htmlFor="terms"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I agree to the{" "}
                <Link
                  href="#"
                  className={`text-[#3788d8] ${
                    isSubmitting
                      ? "pointer-events-none opacity-50"
                      : "hover:underline"
                  }`}
                >
                  Terms of service
                </Link>{" "}
                and{" "}
                <Link
                  href="#"
                  className={`text-[#3788d8] ${
                    isSubmitting
                      ? "pointer-events-none opacity-50"
                      : "hover:underline"
                  }`}
                >
                  Privacy policy
                </Link>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "Setting up your account..." : "Complete Setup"}
            </button>
          </form>
        </div>

        {/* Hero-style Footer Section for Onboarding - Compact Version */}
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
                  GETTING STARTED
                </div>

                {/* Main Heading */}
                <h2 className="text-2xl lg:text-3xl font-bold leading-tight mb-4">
                  Welcome to{" "}
                  <span className="text-yellow-400">FinanceIQ</span> — Your
                  Financial Intelligence Starts Here
                </h2>

                {/* Description */}
                <p className="text-sm lg:text-base text-white/80 mb-6 leading-relaxed">
                  Join thousands of businesses using AI-driven financial
                  analysis, real-time dashboards, and professional management
                  reports to make smarter decisions.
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
                      Native NetSuite API integration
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
                      Real-time financial dashboards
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
                      AI-powered financial analysis
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Content - Dashboard Mockups */}
              <div className="lg:w-1/2 relative">
                <div className="relative max-w-lg mx-auto">
                  {/* Main Dashboard Card - Profitability */}
                  <div className="bg-card rounded-lg shadow-xl p-4 transform rotate-2 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                      <span className="font-semibold text-foreground text-sm">
                        Profitability Analysis
                      </span>
                    </div>
                    <div className="relative w-full h-24 overflow-hidden rounded">
                      <Image
                        src="/profitability.png"
                        alt="Profitability Chart"
                        fill
                        className="object-cover object-center"
                        sizes="300px"
                      />
                    </div>
                  </div>

                  {/* Secondary Cards */}
                  <div className="absolute -top-2 -right-2 bg-white rounded shadow-lg p-3 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-1.5 h-1.5 bg-yellow-50 dark:bg-yellow-900/200 rounded-full"></div>
                      <span className="text-xs font-semibold text-foreground">
                        Expenses
                      </span>
                    </div>
                    <div className="relative h-12 w-16 overflow-hidden rounded">
                      <Image
                        src="/expenses.png"
                        alt="Expenses Chart"
                        fill
                        className="object-cover object-center"
                        sizes="64px"
                      />
                    </div>
                  </div>

                  <div className="absolute -bottom-4 -left-2 bg-white rounded shadow-lg p-3 transform rotate-3 hover:rotate-0 transition-transform duration-300">
                    <div className="flex items-center gap-1 mb-1">
                      <div className="w-1.5 h-1.5 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                      <span className="text-xs font-semibold text-foreground">
                        Revenue
                      </span>
                    </div>
                    <div className="relative h-12 w-16 overflow-hidden rounded">
                      <Image
                        src="/revenue.png"
                        alt="Revenue Chart"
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
