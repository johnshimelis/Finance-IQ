import Link from "next/link";
import Image from "next/image";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PortfolioSection() {
  return (
    <section className="py-8 md:py-12 px-4 bg-[#081D40] dark:bg-gray-800">
      <div className="container mx-auto">
        <div className="flex items-center mb-8">
          <Zap className="h-5 w-5 text-[#FFC615] dark:text-yellow-400 mr-2" />
          <span className="text-white dark:text-gray-200 font-medium uppercase tracking-wide">
            NETSUITE INTEGRATION
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-white dark:text-gray-100 mb-6 leading-tight">
              Direct NetSuite Integration — Fast, Secure, Multi-Entity Financial
              Reporting
            </h2>
            <p className="text-white/80 dark:text-gray-300 text-lg mb-10">
              Connect to NetSuite in 15 minutes and unlock full visibility
              across subsidiaries, currencies, and business dimensions — no
              spreadsheets, no IT team needed.
            </p>

            <div className="space-y-4 mb-12">
              <div className="flex items-start">
                <div className="mt-1 mr-3 flex-shrink-0 w-5 h-5 rounded-full bg-white dark:bg-gray-200 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#081D40] dark:text-gray-800" />
                </div>
                <span className="text-white dark:text-gray-200">
                  <strong className="text-white dark:text-gray-100 font-medium">
                    Native NetSuite API Integration
                  </strong>{" "}
                  — live, secure, ERP-native data sync
                </span>
              </div>

              <div className="flex items-start">
                <div className="mt-1 mr-3 flex-shrink-0 w-5 h-5 rounded-full bg-white dark:bg-gray-200 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#081D40] dark:text-gray-800" />
                </div>
                <span className="text-white dark:text-gray-200">
                  <strong className="text-white dark:text-gray-100 font-medium">
                    Multi-Entity Consolidations
                  </strong>{" "}
                  — effortless roll-ups across subsidiaries
                </span>
              </div>

              <div className="flex items-start">
                <div className="mt-1 mr-3 flex-shrink-0 w-5 h-5 rounded-full bg-white dark:bg-gray-200 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#081D40] dark:text-gray-800" />
                </div>
                <span className="text-white dark:text-gray-200">
                  <strong className="text-white dark:text-gray-100 font-medium">
                    Multi-Currency Reporting
                  </strong>{" "}
                  — real-time financials in transaction or base currency
                </span>
              </div>

              <div className="flex items-start">
                <div className="mt-1 mr-3 flex-shrink-0 w-5 h-5 rounded-full bg-white dark:bg-gray-200 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#081D40] dark:text-gray-800" />
                </div>
                <span className="text-white dark:text-gray-200">
                  <strong className="text-white dark:text-gray-100 font-medium">
                    Full Dimension Support
                  </strong>{" "}
                  — slice reporting by Class, Department, Location
                </span>
              </div>

              <div className="flex items-start">
                <div className="mt-1 mr-3 flex-shrink-0 w-5 h-5 rounded-full bg-white dark:bg-gray-200 flex items-center justify-center">
                  <Check className="h-3 w-3 text-[#081D40] dark:text-gray-800" />
                </div>
                <span className="text-white dark:text-gray-200">
                  <strong className="text-white dark:text-gray-100 font-medium">
                    No Exports Needed
                  </strong>{" "}
                  — always-up-to-date financial analysis straight from your ERP
                </span>
              </div>
            </div>
          </div>

          <div className="relative">
            {/* Dashboard Image */}
            <div className="relative z-10">
              {/* <div className="bg-[#1A2A4A] p-2 rounded-t-lg flex items-center">
                 <div className="flex space-x-1.5 ml-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-50 dark:bg-red-900/200"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-50 dark:bg-yellow-900/200"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-50 dark:bg-green-900/200"></div>
                </div> 
              </div> */}

              <Image
                src="/Improved Bigger BG@4x.png"
                alt="NetSuite Integration Dashboard"
                width={600}
                height={400}
                className="w-full rounded-b-lg"
              />
            </div>

            {/* NetSuite Logo */}
            {/* <div className="absolute -left-4 top-1/3 z-20">
              <div className="bg-card rounded-lg shadow-lg p-4 flex items-center transform -translate-x-1/4">
                <Image
                   src="/netsuite-logo.svg"
                  alt="Oracle NetSuite"
                  width={120}
                  height={40}
                  className="h-8 w-auto"
                />
              </div>
            </div> */}

            {/* Decorative dots */}
            <div className="absolute bottom-0 right-0 transform translate-y-8">
              <div className="grid grid-cols-12 gap-1.5">
                {Array.from({ length: 48 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 bg-[#3788d8]/20 rounded-full"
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
