"use client";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Loader2, CheckCircle, ArrowRight, ArrowLeft } from "lucide-react";

export default function WaitlistPage() {
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    company_name: "",
    phone: "",
    notes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Failed to join waitlist");
        setIsSubmitting(false);
        return;
      }

      setIsSuccess(true);
      setIsSubmitting(false);
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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
              Join the Waiting List
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Get early access to FinanceIQ — We're onboarding new users gradually
            </p>
          </div>

          {isSuccess ? (
            <div className="text-center space-y-6 py-8">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-foreground">
                You're on the list!
              </h2>
              <p className="text-muted-foreground">
                We've received your request. We'll send you an invitation as soon as we're ready to onboard you.
              </p>
              <p className="text-sm text-muted-foreground">
                Check your email ({formData.email}) for updates.
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                <Input
                  name="email"
                  type="email"
                  placeholder="Email Address *"
                  className="border-border rounded-md p-3 h-12 w-full"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    name="first_name"
                    type="text"
                    placeholder="First Name *"
                    className="border-border rounded-md p-3 h-12"
                    value={formData.first_name}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                  />
                  <Input
                    name="last_name"
                    type="text"
                    placeholder="Last Name"
                    className="border-border rounded-md p-3 h-12"
                    value={formData.last_name}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                </div>

                <Input
                  name="company_name"
                  type="text"
                  placeholder="Company Name"
                  className="border-border rounded-md p-3 h-12 w-full"
                  value={formData.company_name}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />

                <Input
                  name="phone"
                  type="tel"
                  placeholder="Phone Number"
                  className="border-border rounded-md p-3 h-12 w-full"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />

                <textarea
                  name="notes"
                  placeholder="Tell us about your use case (Optional)"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={formData.notes}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#3788d8] hover:bg-[#3265b8] text-white font-medium py-3 px-4 rounded-md transition-colors mt-4 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "Joining..." : "Join Waiting List"}
                  {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-muted-foreground text-sm md:text-base">
                  Already have an account?{" "}
                  <Link
                    href="/log-in"
                    className={`text-[#3788d8] ${
                      isSubmitting
                        ? "pointer-events-none opacity-50"
                        : "hover:underline"
                    }`}
                  >
                    Log in
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>

        {/* Hero-style Footer Section for Waitlist - Compact Version */}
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
                  EARLY ACCESS
                </div>

                {/* Main Heading */}
                <h2 className="text-2xl lg:text-3xl font-bold leading-tight mb-4">
                  Be among the first to experience{" "}
                  <span className="text-yellow-400">FinanceIQ</span>
                </h2>

                {/* Description */}
                <p className="text-sm lg:text-base text-white/80 mb-6 leading-relaxed">
                  Join our waiting list to get early access to AI-driven financial
                  analysis, real-time dashboards, and professional management
                  reports.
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
                      Priority access to new features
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
                      Direct support from our team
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
                      Shape the future of FinanceIQ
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

