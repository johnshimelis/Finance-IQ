import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import forcast from "@/public/expenses.png";

export default function CashFlowSection() {
  return (
    <section className="py-6 md:py-10 px-4 bg-white dark:bg-gray-900 border-none">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            {/* Enhanced Header with Icon + Title */}
            <div className="flex items-center gap-6 mb-6">
              {/* Premium Icon Container */}
              <div className="relative group">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:shadow-[#3788d8]/50 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                  <span className="text-2xl md:text-3xl">📊</span>
                </div>
                {/* Animated pulse rings */}
                <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute -inset-2 rounded-2xl border border-[#FFC615]/20 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
              </div>

              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-foreground group-hover:text-[#3788d8] transition-colors duration-300">
                  Online Financial Dashboards
                </h2>
              </div>
            </div>

            <p className="text-muted-foreground text-lg mb-8">
              Always-On Visibility Into Business Performance
            </p>
            <div className="space-y-5">
              {/* Real-Time Data - Enhanced Card */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-transparent to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Enhanced Icon with Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <span className="text-xl">⚡</span>
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    <h3 className="text-xl font-bold text-foreground group-hover:text-[#3788d8] transition-colors duration-300">
                      Real-Time Data
                    </h3>
                  </div>

                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors duration-300">
                    Dashboards update{" "}
                    <strong className="text-[#3788d8]">automatically</strong>{" "}
                    with every close, forecast, or scheduled update from
                    NetSuite.
                  </p>
                </div>
              </div>

              {/* Drill-Down Views - Enhanced Card */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#3788d8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Enhanced Icon with Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <span className="text-xl">🔍</span>
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    <h3 className="text-xl font-bold text-foreground group-hover:text-[#3788d8] transition-colors duration-300">
                      Drill-Down Views
                    </h3>
                  </div>

                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors duration-300">
                    Go beyond static KPIs — click into{" "}
                    <strong className="text-[#3788d8]">
                      subsidiary, department, class, or location views
                    </strong>
                    .
                  </p>
                </div>
              </div>

              {/* Multi-Dimensional Analysis - Enhanced Card */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-[#FFC615]/5 to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Enhanced Icon with Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <span className="text-xl">💻</span>
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    <h3 className="text-xl font-bold text-foreground group-hover:text-[#3788d8] transition-colors duration-300">
                      Multi-Dimensional Analysis
                    </h3>
                  </div>

                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors duration-300">
                    Customize dashboards to highlight what matters most:{" "}
                    <strong className="text-[#3788d8]">
                      revenue, margins, cash flow, growth trends, or operational
                      KPIs
                    </strong>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-xl overflow-hidden shadow-lg">
              <Image
                src="/modular-dashboard.png"
                alt="Financial Dashboard"
                width={600}
                height={500}
                className="w-full"
              />
            </div>

            {/* Decorative dots */}
            <div className="absolute bottom-0 right-0 transform translate-y-8">
              <div className="grid grid-cols-12 gap-1.5">
                {Array.from({ length: 48 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 bg-[#3788d8]/30 rounded-full"
                  ></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
