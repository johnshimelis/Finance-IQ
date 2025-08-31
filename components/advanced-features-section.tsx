import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export default function AdvancedFeaturesSection() {
  return (
    <section className="py-16 md:py-24 px-4 bg-fathom-navy">
      <div className="container mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-white text-center mb-16">Advanced features for groups</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Consolidations Card */}
          <Card className="bg-white rounded-lg overflow-hidden">
            <CardContent className="p-8">
              <div className="relative mb-6">
                <div className="w-12 h-12 bg-fathom-teal rounded-lg flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                      stroke="white"  
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M12 2V22" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M2 12H22" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="absolute top-0 right-0 grid grid-cols-4 gap-1">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <div key={i} className="w-1 h-1 bg-fathom-teal/30 rounded-full"></div>
                  ))}
                </div>
              </div>

              <h3 className="text-2xl font-bold text-fathom-navy mb-4">Consolidations</h3>
              <p className="text-foreground mb-6">
                Effortlessly consolidate financial results for multiple businesses with speed, flexibility, and
                accuracy.
              </p>

              <Link
                href="#"
                className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
              >
                Learn more
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>

          {/* Group Benchmarking Card */}
          <Card className="bg-white rounded-lg overflow-hidden">
            <CardContent className="p-8">
              <div className="relative mb-6">
                <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="9" cy="9" r="5" stroke="white" strokeWidth="2" />
                    <circle cx="15" cy="15" r="5" stroke="white" strokeWidth="2" />
                  </svg>
                </div>
                <div className="absolute top-0 right-0 grid grid-cols-4 gap-1">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <div key={i} className="w-1 h-1 bg-amber-500/30 rounded-full"></div>
                  ))}
                </div>
              </div>

              <h3 className="text-2xl font-bold text-fathom-navy mb-4">Group benchmarking</h3>
              <p className="text-foreground mb-6">
                Visually compare & rank your companies, clients or franchisees. Perfect for franchisees and head office.
              </p>

              <Link
                href="#"
                className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
              >
                Learn more
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
