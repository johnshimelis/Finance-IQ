import { Card } from "@/components/ui/card";
import { ArrowRight, BarChart3, Bot, GitBranch, Rocket } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function ManagementSection() {
  return (
    <section className="py-8 md:py-12 px-4 bg-white dark:bg-gray-900">
      <div className="container mx-auto">
        {/* Mobile: Beautiful Centered Cards with Title */}
        <div className="lg:hidden">
          <div className="text-left mb-8">
            <div className="mb-6">
              <div className="flex items-center gap-4 mb-2">
                {/* Enhanced Mobile Header Icon */}
                <div className="relative group">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 flex-shrink-0">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  {/* Animated pulse ring */}
                  <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>

                <h2 className="text-2xl md:text-3xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                  Board Management Reports
                </h2>
              </div>
              <p className="text-muted-foreground dark:text-white text-base md:text-lg">
                Tell The Story Behind Your Numbers — Professional, Polished
                Reports In Minutes.
              </p>
            </div>

            {/* Mobile Feature Cards - Consistent with Desktop */}
            <div className="space-y-5 px-2 mt-6">
              {/* Fast - Hero Card (Matches Desktop Layout) */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-8 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-[#FFC615]/5 to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 dark:text-white">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Premium Icon with Enhanced Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:shadow-[#3788d8]/50 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <Rocket className="w-8 h-8 text-white" />
                      </div>
                      {/* Double pulse rings */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="absolute -inset-2 rounded-2xl border border-[#FFC615]/20 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                    </div>

                    <h3 className="text-2xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                      Fast
                    </h3>
                  </div>

                  <p className="text-muted-foreground text-lg leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white">
                    Create custom management reports in{" "}
                    <strong className="text-[#3788d8] dark:text-[#3788d8]">
                      minutes
                    </strong>
                    , not hours — ready for board meetings or investor updates.
                  </p>
                </div>
              </div>

              {/* Automated - Matches Desktop */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-transparent to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 dark:text-white">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Enhanced Icon with Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <Bot className="w-7 h-7 text-white" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    <h3 className="text-xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                      Automated
                    </h3>
                  </div>

                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white">
                    Schedule reports to{" "}
                    <strong className="text-[#3788d8] dark:text-[#3788d8]">
                      automatically
                    </strong>{" "}
                    deliver fresh insights weekly, monthly, or quarterly — no
                    manual prep.
                  </p>
                </div>
              </div>

              {/* Flexible - Matches Desktop */}
              <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-6 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                {/* Futuristic background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#3788d8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                <div className="relative z-10 dark:text-white">
                  {/* Icon + Title Row */}
                  <div className="flex items-center gap-4 mb-4">
                    {/* Enhanced Icon with Glow */}
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                        <GitBranch className="w-7 h-7 text-white" />
                      </div>
                      {/* Animated pulse ring */}
                      <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    <h3 className="text-xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                      Flexible
                    </h3>
                  </div>

                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white">
                    Blend text, visuals, and key metrics in a{" "}
                    <strong className="text-[#3788d8] dark:text-[#3788d8]">
                      fully customizable
                    </strong>{" "}
                    report builder — no design skills needed.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Cards with Overlapping Effect */}
          <div className="relative mb-8">
            {/* KPIs Card - Lower z-index */}
            <Card className="w-full p-4 md:p-5 shadow-lg bg-white dark:bg-gray-800 relative z-10 transform -rotate-1">
              <div className="relative w-full">
                <Image
                  src="/report-1.png"
                  alt="KPIs Report"
                  width={400}
                  height={300}
                  className="w-full h-auto rounded-lg"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            </Card>

            {/* Cash Flow Analysis Card - Higher z-index, positioned higher */}
            <Card className="w-full p-4 md:p-5 shadow-xl bg-white dark:bg-gray-800 relative z-20 transform rotate-1 -mt-14 mr-4">
              <div className="relative w-full">
                <Image
                  src="/report-2.png"
                  alt="Cash Flow Analysis Report"
                  width={400}
                  height={300}
                  className="w-full h-auto rounded-lg"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            </Card>
          </div>
        </div>

        {/* Desktop layout */}
        <div className="hidden lg:grid lg:grid-cols-2 gap-12 items-center">
          <div className="relative min-h-[600px]">
            {/* KPIs Card */}
            <Card className="w-full max-w-md p-5 shadow-md bg-white dark:bg-gray-800 absolute -left-4 -top-12 z-10">
              <div className="relative w-full">
                <Image
                  src="/report-1.png"
                  alt="KPIs Report"
                  width={400}
                  height={300}
                  className="w-full h-auto rounded-lg"
                  sizes="(max-width: 1024px) 50vw, 33vw"
                />
              </div>
            </Card>

            {/* Cash Flow Analysis Card */}
            <Card className="w-full max-w-lg p-5 shadow-md bg-white dark:bg-gray-800 absolute -right-4 -top-12 z-20">
              <div className="relative w-full">
                <Image
                  src="/report-2.png"
                  alt="Cash Flow Analysis Report"
                  width={400}
                  height={300}
                  className="w-full h-auto rounded-lg"
                  sizes="(max-width: 1024px) 50vw, 33vw"
                />
              </div>
            </Card>
          </div>

          <div className="lg:mt-0">
            <div className="flex items-start gap-4 mb-6">
              <div>
                <div className="flex items-center gap-6 mb-2">
                  {/* Enhanced Desktop Header Icon */}
                  <div className="relative group">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:shadow-[#3788d8]/50 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                      <BarChart3 className="w-8 h-8 text-white" />
                    </div>
                    {/* Animated pulse rings */}
                    <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="absolute -inset-2 rounded-2xl border border-[#FFC615]/20 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                  </div>

                  <h2 className="text-3xl md:text-4xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                    Board Management Reports
                  </h2>
                </div>
                <p className="text-foreground dark:text-white text-lg">
                  Tell The Story Behind Your Numbers — Professional, Polished
                  Reports In Minutes.
                </p>
              </div>
            </div>

            {/* Feature Cards Design - Futuristic & Professional */}
            <div className="mt-6 md:mt-8">
              {/* Desktop: Futuristic Card Layout (Hidden on Mobile) */}
              <div className="hidden md:block">
                {/* Top Row - Two Cards */}
                <div className="grid md:grid-cols-2 gap-6 mb-6">
                  {/* Automated */}
                  <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-8 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                    {/* Futuristic background glow */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-transparent to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                    <div className="relative z-10 dark:text-white">
                      {/* Icon + Title Row */}
                      <div className="flex items-center gap-4 mb-6">
                        {/* Enhanced Icon with Glow */}
                        <div className="relative flex-shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                            <Bot className="w-8 h-8 text-white" />
                          </div>
                          {/* Animated pulse ring */}
                          <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        </div>

                        <h3 className="text-xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                          Automated
                        </h3>
                      </div>

                      <p className="text-muted-foreground leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white">
                        Schedule reports to{" "}
                        <strong className="text-[#3788d8] dark:text-[#3788d8]">
                          automatically
                        </strong>{" "}
                        deliver fresh insights weekly, monthly, or quarterly —
                        no manual prep.
                      </p>
                    </div>
                  </div>

                  {/* Flexible */}
                  <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-8 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 overflow-hidden">
                    {/* Futuristic background glow */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#3265b8]/5 via-transparent to-[#3788d8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                    <div className="relative z-10 dark:text-white">
                      {/* Icon + Title Row */}
                      <div className="flex items-center gap-4 mb-6">
                        {/* Enhanced Icon with Glow */}
                        <div className="relative flex-shrink-0">
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:shadow-[#3788d8]/40 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                            <GitBranch className="w-8 h-8 text-white" />
                          </div>
                          {/* Animated pulse ring */}
                          <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        </div>

                        <h3 className="text-xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                          Flexible
                        </h3>
                      </div>

                      <p className="text-muted-foreground leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white">
                        Blend text, visuals, and key metrics in a{" "}
                        <strong className="text-[#3788d8] dark:text-[#3788d8]">
                          fully customizable
                        </strong>{" "}
                        report builder — no design skills needed.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom Row - Full Width Fast Card */}
                <div className="flex justify-center">
                  <div className="group relative bg-gradient-to-br from-white via-blue-50/30 to-blue-100/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-10 hover:border-[#3788d8]/40 transition-all duration-500 hover:shadow-2xl hover:shadow-[#3788d8]/20 hover:-translate-y-2 w-full max-w-2xl overflow-hidden">
                    {/* Enhanced background glow */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#3788d8]/5 via-[#FFC615]/5 to-[#3265b8]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                    <div className="relative z-10 dark:text-white">
                      {/* Icon + Title Row */}
                      <div className="flex items-center gap-6 mb-6">
                        {/* Premium Icon with Enhanced Glow */}
                        <div className="relative flex-shrink-0">
                          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#3788d8] via-[#3265b8] to-[#2c5aa0] flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:shadow-[#3788d8]/50 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                            <Rocket className="w-10 h-10 text-white" />
                          </div>
                          {/* Double pulse rings */}
                          <div className="absolute inset-0 rounded-2xl border-2 border-[#3788d8]/30 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                          <div className="absolute -inset-2 rounded-2xl border border-[#FFC615]/20 animate-pulse opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                        </div>

                        <h3 className="text-2xl font-bold text-foreground dark:text-white group-hover:text-[#3788d8] transition-colors duration-300">
                          Fast
                        </h3>
                      </div>

                      <p className="text-muted-foreground text-lg leading-relaxed group-hover:text-foreground dark:group-hover:text-white transition-colors duration-300 dark:text-white max-w-lg">
                        Create custom management reports in{" "}
                        <strong className="text-[#3788d8] dark:text-[#3788d8]">
                          minutes
                        </strong>
                        , not hours — ready for board meetings or investor
                        updates.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
