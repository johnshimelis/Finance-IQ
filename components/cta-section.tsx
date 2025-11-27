import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Clock, CheckCircle, BarChart3 } from "lucide-react";

export default function CTASection() {
  return (
    <section className="pt-8 md:pt-12 pb-4 md:pb-6 px-4 bg-[#081D40] dark:bg-gray-800 overflow-hidden relative">
      {/* Background gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#081D40] via-[#3788d8]/10 to-[#081D40]"></div>

      <div className="container mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-[#3788d8]/20 border border-[#3788d8]/30 rounded-full px-3 py-1">
              <Clock className="w-3 h-3 text-[#3788d8]" />
              <span className="text-[#3788d8] font-medium text-xs">
                15-MINUTE SETUP
              </span>
            </div>
            {/* Main headline */}
            <h2 className="text-2xl md:text-3xl font-bold text-white dark:text-gray-100 leading-tight">
              Get Started with Finance
              <span className="text-[#FFC615] dark:text-yellow-400">IQ</span> —
              Connect Your NetSuite Data in 15 Minutes
            </h2>

            {/* Subheadline */}
            <p className="text-base text-gray-300 dark:text-gray-400 leading-relaxed">
              Sign up today, connect NetSuite in under 15 minutes, and get
              real-time dashboards, AI-driven financial analysis, and
              professional management reports the same day.
            </p>

            {/* Feature checkmarks */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-white" />
                <span className="text-gray-300 dark:text-gray-400 text-sm">
                  Native NetSuite API integration
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-white" />
                <span className="text-gray-300 dark:text-gray-400 text-sm">
                  Real-time financial dashboards
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-white" />
                <span className="text-gray-300 dark:text-gray-400 text-sm">
                  AI-powered financial analysis
                </span>
              </div>
            </div>

            {/* CTA Button */}
            <div className="pt-2">
              <Button className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-[#081D40] border-none px-6 py-3 text-base font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                <BarChart3 className="w-4 h-4 mr-2" />
                <a href="/waitlist">Join Waiting List</a>
              </Button>
            </div>
          </div>

          <div className="relative flex justify-center">
            {/* Grouped Dashboard Screenshots - Much larger sizes */}
            <div className="relative w-[600px] h-[500px]">
              {/* Revenue Chart - Back left */}
              <div className="absolute top-0 left-0 w-[300px] transform -rotate-12 shadow-lg z-10">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-[#3788d8]/20 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-4 h-4 bg-[#3788d8] rounded-full"></div>
                    <span className="text-base font-medium text-foreground">
                      Revenue
                    </span>
                  </div>
                  <Image
                    src="/revenue.png"
                    alt="Revenue Analysis Dashboard"
                    width={300}
                    height={225}
                    className="rounded-lg"
                  />
                </div>
              </div>

              {/* Expenses Chart - Back right */}
              <div className="absolute top-0 right-0 w-[300px] transform rotate-12 shadow-lg z-10">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-[#FFC615]/30 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-4 h-4 bg-[#FFC615] rounded-full"></div>
                    <span className="text-base font-medium text-foreground">
                      Expenses
                    </span>
                  </div>
                  <Image
                    src="/expenses.png"
                    alt="Expense Analysis Dashboard"
                    width={300}
                    height={225}
                    className="rounded-lg"
                  />
                </div>
              </div>

              {/* Profitability Chart - Front center */}
              <div className="absolute top-20 left-1/2 transform -translate-x-1/2 w-[340px] shadow-xl z-20">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-[#3265b8]/20 dark:border-gray-700">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-4 h-4 bg-[#3265b8] rounded-full"></div>
                    <span className="text-base font-medium text-foreground">
                      Profitability
                    </span>
                  </div>
                  <Image
                    src="/profitability.png"
                    alt="Profitability Analysis Dashboard"
                    width={340}
                    height={260}
                    className="rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
