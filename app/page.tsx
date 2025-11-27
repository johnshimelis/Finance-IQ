"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { createClient } from "@/utils/supabase/client";
import { Loading } from "@/components/ui/loading";
import AnnouncementBar from "@/components/announcement-bar";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";
import Navbar from "@/components/navbar";
import HeroSection from "@/components/hero-section";
import ManagementSection from "@/components/management-section";
import CashFlowSection from "@/components/cash-flow-section";
import PortfolioSection from "@/components/portfolio-section";
import FinancialAnalysisSection from "@/components/financial-analysis-section";
import AdvancedFeaturesSection from "@/components/advanced-features-section";
import TestimonialsSection from "@/components/testimonials-section";
import IntegrationsSection from "@/components/integrations-section";
import SocialProofSection from "@/components/social-proof-section";
import CTASection from "@/components/cta-section";
import Footer from "@/components/footer";
import AuthCodeHandler from "@/components/auth-code-handler";

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);

  return (
    <main className="min-h-screen flex flex-col homepage-light-theme">
      <Suspense fallback={<Loading size="lg" className="min-h-screen" />}>
        <AuthCodeHandler setIsProcessing={setIsProcessing} />
      </Suspense>

      {isProcessing ? (
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4 text-gray-900">
              Welcome to FianaceIQ
            </h1>
            <p className="text-muted-foreground">Confirming your account...</p>
          </div>
        </div>
      ) : (
        <>
          <AnnouncementBar />
          <Navbar />
          <HeroSection />
          {/* <div className="py-4 md:py-6"></div> */}
          <ManagementSection />
          <div className="py-4 md:py-6"></div>
          <CashFlowSection />
          {/* <div className="py-4 md:py-6"></div> */}
          <PortfolioSection />
          {/* <div className="py-4 md:py-6"></div> */}
          <FinancialAnalysisSection />
          {/* <div className="py-4 md:py-6"></div> */}
          {/* <AdvancedFeaturesSection /> */}
          {/* <TestimonialsSection /> */}
          {/* <IntegrationsSection /> */}
          {/* <SocialProofSection /> */}
          <CTASection />
          <Footer />
        </>
      )}
    </main>
  );
}
