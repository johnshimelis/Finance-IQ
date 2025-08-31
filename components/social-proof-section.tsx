import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"

export default function SocialProofSection() {
  return (
    <section className="py-16 md:py-24 px-4 bg-white">
      <div className="container mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-fathom-navy text-center mb-16">
          Powering insights for <span className="text-fathom-teal">90,000+</span> businesses worldwide
        </h2>

        {/* Company Logos */}
        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 mb-8">
          {/* Zapier Logo */}
          <div className="h-8 relative w-32">
            <Image 
              src="https://cdn.prod.website-files.com/5fbe9eea37575d6196a6d157/5fc6474859bbf3108fc500a7_zapier-logo.svg"
              alt="Zapier Logo"
              width={150}
              height={32}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* Autopilot Logo */}
          <div className="h-8 relative w-32">
            <Image 
              src="https://cdn.prod.website-files.com/5fbe9eea37575d6196a6d157/60a2f2b4fa03f5ac4794bb11_Autopilot_logo.svg"
              alt="Autopilot Logo"
              width={150}
              height={32}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* SpareRoom Logo */}
          <div className="h-8 relative w-32">
            <Image 
              src="https://cdn.prod.website-files.com/5fbe9eea37575d6196a6d157/60dbf29ff235508c68d042b9_SpareRoom.svg" 
              alt="SpareRoom Logo"
              width={150}
              height={32}
              style={{ objectFit: 'contain' }}
            />
          </div>

          {/* Linnworks Logo */}
          <div className="h-8 relative w-32">
            <Image 
              src="https://cdn.prod.website-files.com/5fbe9eea37575d6196a6d157/5fc64748d088cdcd1faf845a_linnworks-logo.svg" 
              alt="Linnworks Logo"
              width={150}
              height={32}
              style={{ objectFit: 'contain' }}
            />
          </div>
        </div>

        <div className="flex justify-center mb-16">
          <Link
            href="#"
            className="flex items-center text-fathom-navy hover:text-fathom-teal transition-colors font-medium"
          >
            Read customer stories
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>

        <hr className="border-border mb-16" />

        {/* Testimonial */}
        <div className="max-w-3xl mx-auto text-center">
          <div className="flex justify-center mb-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <svg
                key={star}
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="#4ECDC4"
                className="mx-1"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
              </svg>
            ))}
          </div>

          <p className="text-xl md:text-2xl text-fathom-navy mb-8">
            "A game changer for businesses that are ready to propel their growth and profitability"
          </p>

          <div className="flex items-center justify-center">
            <div className="w-16 h-16 rounded-full overflow-hidden mr-4">
              <Image
                src="https://d6ehjqrqtzoun.cloudfront.net/10278492-fea5-4bfe-999e-fc37014cd9b4.jpg"
                alt="Tricia O'Connor"
                width={64}
                height={64}
                className="rounded-full bg-secondary"
              />
            </div>
            <div className="text-left">
              <p className="font-medium text-xl text-fathom-navy italic">Tricia O'Connor</p>
              <p className="text-muted-foreground">Founder, O'Connor CPA Firm</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
