import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  MessageCircle,
  TrendingUp,
  Search,
  BarChart3,
  Sparkles,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FinancialAnalysisSection() {
  return (
    <section className="py-8 md:py-12 px-4 bg-gradient-to-br from-gray-50 to-blue-50/30 dark:from-gray-800 dark:to-gray-900">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-12">
          <div>
            <div className="flex items-center mb-6">
              <div className="w-8 h-8 bg-[#3788d8] rounded-full flex items-center justify-center mr-3">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-[#3788d8] font-medium uppercase tracking-wide">
                AI-POWERED INSIGHTS
              </span>
            </div>

            {/* Enhanced Header with Icon + Title */}
            <div className="flex items-center gap-6 mb-6">
              {/* Premium AI Icon Container */}
              <div className="relative group">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:shadow-[#3788d8]/50 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                  <Bot className="w-8 h-8 md:w-10 md:h-10 text-white" />
                </div>
                {/* Animated pulse rings */}
                <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute -inset-2 rounded-2xl border border-[#FFC615]/20 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
              </div>

              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                  Meet Finley — Your AI Financial Advisor for NetSuite
                </h2>
              </div>
            </div>
            <p className="text-muted-foreground dark:text-white text-lg mb-8">
              Finley delivers AI-powered financial analysis built directly on
              your NetSuite data — instant answers to your most important
              financial questions, anytime.
            </p>

            <Button className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-foreground px-8 py-6 text-base mb-12 font-semibold" asChild>
              <a href="/waitlist">Join Waiting List</a>
            </Button>

            {/* AI Chat Interface Preview - Enhanced */}
            <div className="group relative bg-gradient-to-br from-white via-yellow-50/30 to-orange-100/20 rounded-2xl border border-orange-200/60 p-8 hover:border-[#FFC615]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#FFC615]/20 hover:-translate-y-2 overflow-hidden">
              {/* Futuristic background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#FFC615]/5 via-transparent to-[#FFD700]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10">
                {/* Enhanced Header with Icon + Title */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFC615] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#FFC615]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <MessageCircle className="w-6 h-6 text-foreground" />
                    </div>
                    {/* Animated pulse ring */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#FFC615]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>
                  <h4 className="text-lg font-bold text-foreground dark:text-white group-hover:text-[#FFC615] transition-colors duration-300">
                    Example Prompt:
                  </h4>
                </div>

                {/* Enhanced Query Box */}
                <div className="bg-gradient-to-r from-[#3788d8]/10 to-white p-6 rounded-2xl mb-6 border border-[#3788d8]/20 group-hover:border-[#3788d8]/40 transition-all duration-300">
                  <p className="text-foreground dark:text-white font-bold text-lg group-hover:text-[#3788d8] transition-colors duration-300">
                    "Explain our margin changes by product line this quarter."
                  </p>
                </div>

                {/* Enhanced Success Indicator */}
                <div className="flex items-center text-[#3788d8] group-hover:text-[#3265b8] transition-colors duration-300">
                  <div className="relative mr-3">
                    <div className="w-6 h-6 bg-[#3788d8] rounded-full flex items-center justify-center group-hover:bg-[#3265b8] transition-colors duration-300 group-hover:scale-110">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                  </div>
                  <span className="font-medium leading-relaxed">
                    Instant breakdown, ready for your next leadership meeting.
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative">
            <h3 className="text-2xl font-bold text-foreground dark:text-white mb-6">
              What You Can Ask Finley with AI-Powered Insights:
            </h3>

            {/* AI Query Examples - Enhanced Cards */}
            <div className="space-y-6">
              {/* Query 1 - Enhanced */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-1 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-transparent to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <MessageCircle className="w-6 h-6 text-white" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-bold text-foreground dark:text-white mb-3 group-hover:text-[#3788d8] transition-colors duration-300">
                      "Why did gross margin decline last month?"
                    </p>
                    <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                      Finley's AI reviews your live financial data and
                      highlights key drivers behind margin shifts.
                    </p>
                  </div>
                </div>
              </div>

              {/* Query 2 - Enhanced */}
              <div className="group relative bg-gradient-to-br from-white via-yellow-50/30 to-orange-100/20 rounded-2xl border border-orange-200/60 p-6 hover:border-[#FFC615]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#FFC615]/20 hover:-translate-y-1 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#FFC615]/5 via-transparent to-[#FFD700]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-2xl bg-[#FFC615] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#FFC615]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <BarChart3 className="w-6 h-6 text-foreground" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#FFC615]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-bold text-foreground dark:text-white mb-3 group-hover:text-[#FFC615] transition-colors duration-300">
                      "What are our top 3 profitability drivers this quarter?"
                    </p>
                    <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                      Get instant visibility into your most impactful revenue or
                      cost factors.
                    </p>
                  </div>
                </div>
              </div>

              {/* Query 3 - Enhanced */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-1 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#3788d8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-bold text-foreground dark:text-white mb-3 group-hover:text-[#3788d8] transition-colors duration-300">
                      "How has EBITDA trended over the last four quarters?"
                    </p>
                    <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                      Quickly analyze quarterly performance with AI-generated
                      summaries and trend visualizations.
                    </p>
                  </div>
                </div>
              </div>

              {/* Query 4 - Enhanced */}
              <div className="group relative bg-gradient-to-br from-white via-indigo-50/30 to-purple-100/20 rounded-2xl border border-indigo-200/60 p-6 hover:border-[#3265b8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3265b8]/20 hover:-translate-y-1 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#4C51BF]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-2xl bg-[#3265b8] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3265b8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <Search className="w-6 h-6 text-white" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3265b8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-lg font-bold text-foreground dark:text-white mb-3 group-hover:text-[#3265b8] transition-colors duration-300">
                      "Which department had the largest cost variance this
                      month?"
                    </p>
                    <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                      Identify unusual spend patterns or budget variances
                      without digging into reports.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Decorative AI Elements */}
            <div className="absolute -top-4 -right-4 w-16 h-16 bg-[#3788d8]/10 rounded-full"></div>
            <div className="absolute -bottom-4 -left-4 w-12 h-12 bg-[#FFC615]/20 rounded-full"></div>
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-2xl font-bold text-foreground dark:text-white mb-8 text-center">
            Why Teams Love Finley's AI-Powered Financial Analysis:
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* AI-Powered Financial Trend Analysis */}
            <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-8 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
              {/* Futuristic background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-transparent to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10">
                {/* Icon + Title Row */}
                <div className="flex items-center gap-4 mb-6">
                  {/* Enhanced Icon with Glow */}
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    {/* Animated pulse ring */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>

                  <h4 className="text-lg font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                    AI-Powered Financial Trend Analysis
                  </h4>
                </div>

                <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                  Get instant trend analysis and pattern recognition across all
                  your financial data streams.
                </p>
              </div>
            </div>

            {/* Instant Profitability Insights from NetSuite */}
            <div className="group relative bg-gradient-to-br from-white via-yellow-50/30 to-orange-100/20 rounded-2xl border border-orange-200/60 p-8 hover:border-[#FFC615]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#FFC615]/20 hover:-translate-y-2 overflow-hidden">
              {/* Futuristic background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#FFC615]/5 via-transparent to-[#FFD700]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10">
                {/* Icon + Title Row */}
                <div className="flex items-center gap-4 mb-6">
                  {/* Enhanced Icon with Glow */}
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFC615] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#FFC615]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <BarChart3 className="w-6 h-6 text-foreground" />
                    </div>
                    {/* Animated pulse ring */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#FFC615]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>

                  <h4 className="text-lg font-bold text-foreground dark:text-white group-hover:text-[#FFC615] transition-colors duration-300">
                    Instant Profitability Insights from NetSuite
                  </h4>
                </div>

                <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                  Direct connection to your NetSuite data for real-time
                  profitability analysis and insights.
                </p>
              </div>
            </div>

            {/* AI-Driven Variance Reporting Across Entities */}
            <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-8 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
              {/* Futuristic background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#3788d8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10">
                {/* Icon + Title Row */}
                <div className="flex items-center gap-4 mb-6">
                  {/* Enhanced Icon with Glow */}
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#3788d8] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <Search className="w-6 h-6 text-white" />
                    </div>
                    {/* Animated pulse ring */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>

                  <h4 className="text-lg font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                    AI-Driven Variance Reporting Across Entities
                  </h4>
                </div>

                <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                  Automatically identify and explain variances across multiple
                  entities and business units.
                </p>
              </div>
            </div>

            {/* Plain English Financial Queries with Real-Time ERP Data */}
            <div className="group relative bg-gradient-to-br from-white via-indigo-50/30 to-purple-100/20 rounded-2xl border border-indigo-200/60 p-8 hover:border-[#3265b8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3265b8]/20 hover:-translate-y-2 overflow-hidden">
              {/* Futuristic background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#4C51BF]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <div className="relative z-10">
                {/* Icon + Title Row */}
                <div className="flex items-center gap-4 mb-6">
                  {/* Enhanced Icon with Glow */}
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#3265b8] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3265b8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <MessageCircle className="w-6 h-6 text-white" />
                    </div>
                    {/* Animated pulse ring */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#3265b8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  </div>

                  <h4 className="text-lg font-bold text-foreground dark:text-white group-hover:text-[#3265b8] transition-colors duration-300">
                    Plain English Financial Queries with Real-Time ERP Data
                  </h4>
                </div>

                <p className="text-muted-foreground dark:text-gray-300 leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300">
                  Ask complex financial questions in plain English and get
                  instant answers from your live ERP data.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
