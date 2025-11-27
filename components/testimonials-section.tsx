"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight, ChevronDown, ChevronUp, Quote } from "lucide-react"
import { useState } from "react"

export default function TestimonialsSection() {
  const [activeTab, setActiveTab] = useState("small-medium")

  return (
    <section className="py-16 md:py-24 px-4 bg-white">
      <div className="container mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-fathom-navy text-center mb-4">
          Loved by forward thinking businesses
        </h2>
        <p className="text-center text-foreground max-w-3xl mx-auto mb-16">
          Business advisors, CFOs and business managers at companies of every size and industry rely on Fathom for their
          financial reporting and planning needs.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative">
            <div className="relative w-64 h-64 mx-auto md:mx-0">
              <div className="absolute inset-0 bg-fathom-teal/20 rounded-full transform scale-125 blur-md transition-all duration-300"></div>
              <div className="absolute -top-6 -left-6">
                <Quote className="h-12 w-12 text-fathom-teal/40 rotate-180" />   
              </div>
              <div className="absolute -bottom-2 -right-2">
                <Quote className="h-12 w-12 text-fathom-teal/40" />
              </div>
              <div className="relative rounded-full overflow-hidden aspect-square shadow-xl h-full w-full">
                <Image
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?fm=jpg&q=60&w=300&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8cmFuZG9tJTIwcGVvcGxlfGVufDB8fDB8fHww"
                  alt="Sam Coverdale"
                  width={300}
                  height={300}
                  className="relative z-10 object-cover w-full h-full"
                  priority
                />
              </div>
            </div>
            <div className="mt-4 text-center md:text-left">
              <p className="text-xl font-medium text-fathom-navy italic">Sam Coverdale</p>
              <p className="text-muted-foreground">Founder - Polperro Winery</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Small & Medium Business Tab */}
            <div className="border-l-4 border-fathom-teal">
              <div
                className={`pl-6 pr-4 py-4 ${activeTab === "small-medium" ? "bg-muted" : "bg-white"} cursor-pointer`}
                onClick={() => setActiveTab(activeTab === "small-medium" ? "" : "small-medium")}
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-fathom-navy">Small & Medium Business</h3>
                  {activeTab === "small-medium" ? (
                    <ChevronUp className="h-5 w-5 text-fathom-navy" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-fathom-navy" />
                  )}
                </div>

                {activeTab === "small-medium" && (
                  <div className="mt-4 space-y-4">
                    <p className="text-foreground">
                      Whether reporting to investors, lenders or updating your management team, you'll always be
                      prepared with FianaceIQ.
                    </p>
                    <Link
                      href="#"
                      className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
                    >
                      Learn more
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Business Advisors Tab */}
            <div className={`border-l-4 ${activeTab === "advisors" ? "border-fathom-teal" : "border-transparent"}`}>
              <div
                className={`pl-6 pr-4 py-4 ${activeTab === "advisors" ? "bg-muted" : "bg-white"} cursor-pointer`}
                onClick={() => setActiveTab(activeTab === "advisors" ? "" : "advisors")}
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-fathom-navy">Business Advisors</h3>
                  {activeTab === "advisors" ? (
                    <ChevronUp className="h-5 w-5 text-fathom-navy" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-fathom-navy" />
                  )}
                </div>

                {activeTab === "advisors" && (
                  <div className="mt-4 space-y-4">
                    <p className="text-foreground">
                      Help your clients understand their financial performance and make better business decisions.
                    </p>
                    <Link
                      href="#"
                      className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
                    >
                      Learn more
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Franchises & Groups Tab */}
            <div className={`border-l-4 ${activeTab === "franchises" ? "border-fathom-teal" : "border-transparent"}`}>
              <div
                className={`pl-6 pr-4 py-4 ${activeTab === "franchises" ? "bg-muted" : "bg-white"} cursor-pointer`}
                onClick={() => setActiveTab(activeTab === "franchises" ? "" : "franchises")}
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-fathom-navy">Franchises & Groups</h3>
                  {activeTab === "franchises" ? (
                    <ChevronUp className="h-5 w-5 text-fathom-navy" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-fathom-navy" />
                  )}
                </div>

                {activeTab === "franchises" && (
                  <div className="mt-4 space-y-4">
                    <p className="text-foreground">
                      Monitor performance across your entire network and identify opportunities for improvement.
                    </p>
                    <Link
                      href="#"
                      className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
                    >
                      Learn more
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
