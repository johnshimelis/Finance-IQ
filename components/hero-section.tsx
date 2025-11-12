import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrendingUp, BarChart3, PieChart, DollarSign } from "lucide-react";
import Image from "next/image";
import { createClient } from "@/utils/supabase/client";
import { useEffect, useState } from "react";

export default function HeroSection() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkAuthStatus = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(!!data.session);
    };

    checkAuthStatus();
  }, []);
  return (
    <section className="bg-[#081D40] dark:bg-gray-900 py-2 md:py-10 px-4 overflow-hidden">
      <div className="container mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div className="space-y-8">
          <h1 className="text-4xl md:text-5xl xl:text-6xl font-bold text-white dark:text-gray-100 leading-tight">
            NetSuite Financial Reporting & AI-Powered Insights
          </h1>

          <p className="text-white/80 dark:text-gray-300 text-lg md:text-xl leading-relaxed max-w-2xl">
            Effortlessly transform your NetSuite data into real-time dashboards,
            board-ready reports, and CFO-level insights — in minutes, not days.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            {!isLoggedIn && (
              <Button
                asChild
                className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-foreground border-none px-8 py-6 text-lg font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                <a href="/waitlist">Join Waiting List</a>
              </Button>
            )}
            {!isLoggedIn && (
              <Button
                asChild
                variant="outline"
                className="bg-[#0074C7] text-white hover:bg-[#0074C7]/90 px-8 py-6 text-lg font-semibold border-none rounded-lg transition-all duration-200"
              >
                <a href="/log-in">View Demo</a>
              </Button>
            )}
          </div>

          {/* Professional FP&A Features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8">
            <div className="group relative bg-white/5 dark:bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-white/10 dark:border-gray-700/50 hover:border-[#3788d8]/40 dark:hover:border-blue-400/50 transition-all duration-500 hover:shadow-xl hover:shadow-[#3788d8]/20 dark:hover:shadow-blue-400/20 hover:-translate-y-1 overflow-hidden">
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/10 via-transparent to-[#3265b8]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10 flex items-start space-x-3">
                {/* Premium Icon Container */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  {/* Animated pulse ring */}
                  <div className="absolute inset-0 rounded-xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>

                <div>
                  <h3 className="text-white dark:text-gray-200 font-semibold text-base mb-1 group-hover:text-[#FFC615] dark:group-hover:text-yellow-400 transition-colors duration-300">
                    Real-Time P&L Analysis
                  </h3>
                  <p className="text-white/80 dark:text-gray-400 text-xs leading-relaxed group-hover:text-white/90 dark:group-hover:text-gray-300 transition-colors duration-300">
                    Automated variance reporting with{" "}
                    <strong>drill-down</strong> capabilities
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/5 dark:bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-white/10 dark:border-gray-700/50 hover:border-[#3788d8]/40 dark:hover:border-blue-400/50 transition-all duration-500 hover:shadow-xl hover:shadow-[#3788d8]/20 dark:hover:shadow-blue-400/20 hover:-translate-y-1 overflow-hidden">
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/10 via-transparent to-[#3788d8]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10 flex items-start space-x-3">
                {/* Premium Icon Container */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                    <PieChart className="h-5 w-5 text-white" />
                  </div>
                  {/* Animated pulse ring */}
                  <div className="absolute inset-0 rounded-xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>

                <div>
                  <h3 className="text-white dark:text-gray-200 font-semibold text-base mb-1 group-hover:text-[#FFC615] dark:group-hover:text-yellow-400 transition-colors duration-300">
                    Rolling Forecasts
                  </h3>
                  <p className="text-white/80 dark:text-gray-400 text-xs leading-relaxed group-hover:text-white/90 dark:group-hover:text-gray-300 transition-colors duration-300">
                    Dynamic <strong>13-week</strong> cash flow and budget
                    modeling
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/5 dark:bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-white/10 dark:border-gray-700/50 hover:border-[#3788d8]/40 dark:hover:border-blue-400/50 transition-all duration-500 hover:shadow-xl hover:shadow-[#3788d8]/20 dark:hover:shadow-blue-400/20 hover:-translate-y-1 overflow-hidden">
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#FFC615]/5 via-transparent to-[#3788d8]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10 flex items-start space-x-3">
                {/* Premium Icon Container */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                    <DollarSign className="h-5 w-5 text-white" />
                  </div>
                  {/* Animated pulse ring */}
                  <div className="absolute inset-0 rounded-xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>

                <div>
                  <h3 className="text-white dark:text-gray-200 font-semibold text-base mb-1 group-hover:text-[#FFC615] dark:group-hover:text-yellow-400 transition-colors duration-300">
                    Executive Dashboards
                  </h3>
                  <p className="text-white/80 dark:text-gray-400 text-xs leading-relaxed group-hover:text-white/90 dark:group-hover:text-gray-300 transition-colors duration-300">
                    Board-ready KPIs with <strong>automated</strong> commentary
                  </p>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/5 dark:bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-white/10 dark:border-gray-700/50 hover:border-[#3788d8]/40 dark:hover:border-blue-400/50 transition-all duration-500 hover:shadow-xl hover:shadow-[#3788d8]/20 dark:hover:shadow-blue-400/20 hover:-translate-y-1 overflow-hidden">
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#2c5aa0]/10 via-transparent to-[#3788d8]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10 flex items-start space-x-3">
                {/* Premium Icon Container */}
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                    <TrendingUp className="h-5 w-5 text-white" />
                  </div>
                  {/* Animated pulse ring */}
                  <div className="absolute inset-0 rounded-xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>

                <div>
                  <h3 className="text-white dark:text-gray-200 font-semibold text-base mb-1 group-hover:text-[#FFC615] dark:group-hover:text-yellow-400 transition-colors duration-300">
                    Scenario Planning
                  </h3>
                  <p className="text-white/80 dark:text-gray-400 text-xs leading-relaxed group-hover:text-white/90 dark:group-hover:text-gray-300 transition-colors duration-300">
                    Multi-dimensional <strong>what-if</strong> analysis and
                    modeling
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative">
          <FinancialDashboardPreview />
        </div>
      </div>
    </section>
  );
}

function FinancialDashboardPreview() {
  return (
    <div className="relative w-full h-[600px] md:h-[700px]">
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-10">
        <div className="grid grid-cols-12 gap-1 h-full">
          {Array.from({ length: 144 }).map((_, i) => (
            <div key={i} className="bg-[#3788d8] rounded-sm"></div>
          ))}
        </div>
      </div>

      {/* Large Oracle NetSuite Logo - Prominent Display */}
      <div className="absolute top-[20px] right-20 bg-white dark:bg-white rounded-2xl p-8 md:p-12 shadow-2xl border border-border dark:border-gray-700 z-20">
        <div className="flex flex-col items-center space-y-2">

          <Image
            src="/Improved Logo@4x.png"
            alt="Oracle NetSuite"
            width={280}
            height={80}
            className="h-12 md:h-16 w-auto"

          />
          {/* <div className="flex flex-col items-start">
            <div className="text-[#081D40] font-medium text-2xl md:text-3xl tracking-tight">
              ORACLE
            </div>
            <div className="text-[#081D40] font-bold text-3xl md:text-4xl leading-tight -mt-1">
              NetSuite
            </div>
          </div> */}
        </div>
      </div>

      {/* Revenue Chart */}
      <Card className="absolute top-[120px] left-0 w-[280px] md:w-[320px] p-4 md:p-6 shadow-2xl bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-l-4 border-l-[#3788d8] dark:border-l-blue-400">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base md:text-lg font-semibold text-foreground">
            Revenue Analysis
          </h3>
          <div className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded">
            Live Data
          </div>
        </div>
        <div className="relative w-full h-[140px] md:h-[160px] overflow-hidden rounded-lg">
          <Image
            src="/revenue.png"
            alt="Revenue Chart"
            fill
            className="object-cover object-center"
            sizes="(max-width: 768px) 280px, 320px"
          />
        </div>
        <div className="mt-3 text-center">
          <div className="text-sm text-muted-foreground">
            Current Month Performance
          </div>
          <div className="text-lg font-bold text-[#3788d8] dark:text-blue-400">
            ↗ 12.5% Growth
          </div>
        </div>
      </Card>

      {/* Profitability Chart */}
      <Card className="absolute top-[320px] right-0 w-[300px] md:w-[340px] p-4 md:p-6 shadow-2xl bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-l-4 border-l-[#3788d8] dark:border-l-blue-400">
        <h3 className="text-base md:text-lg font-semibold text-foreground mb-4">
          Profitability Analysis
        </h3>
        <div className="relative w-full h-[140px] md:h-[160px] overflow-hidden rounded-lg">
          <Image
            src="/profitability.png"
            alt="Profitability Chart"
            fill
            className="object-cover object-center"
            sizes="(max-width: 768px) 300px, 340px"
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
          <div className="text-center">
            <div className="text-[#3788d8] dark:text-blue-400 font-bold text-lg">
              68%
            </div>
            <div className="text-muted-foreground text-xs">Gross Margin</div>
          </div>
          <div className="text-center">
            <div className="text-[#3788d8] dark:text-blue-400 font-bold text-lg">
              18%
            </div>
            <div className="text-muted-foreground text-xs">Net Margin</div>
          </div>
        </div>
      </Card>

      {/* AI Chat Interface Overlay */}
      <Card className="absolute bottom-4 left-4 right-4 bg-card dark:bg-gray-800 rounded-lg shadow-2xl p-3 md:p-4 border border-border dark:border-gray-700">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-[#3788d8] dark:bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
            <svg
              className="w-4 h-4 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="bg-secondary rounded-lg p-3 mb-2">
              <p className="text-foreground text-sm">
                💬 "Why did gross margin drop last month?"
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-[#3788d8] dark:bg-blue-400 rounded-full animate-bounce"></div>
                <div
                  className="w-2 h-2 bg-[#3265b8] dark:bg-blue-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                ></div>
                <div
                  className="w-2 h-2 bg-[#3788d8] dark:bg-blue-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
              </div>
              <span className="text-muted-foreground text-xs">
                AI analyzing your data...
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
