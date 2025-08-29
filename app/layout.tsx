import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Providers } from "@/app/providers"
import { StickyFeedbackButton } from "@/components/ui/sticky-feedback-button"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { GlobalErrorHandler } from "@/components/GlobalErrorHandler"
import { OptimisticNavigationContextProvider } from "@/app/context/OptimisticNavigationContext"
// import PostLoginRedirect from "./components/PostLoginRedirect"
import PostLoginRedirect from "@/app/components/PostLoginRedirect"
import { FullPageLoading } from "@/components/ui/full-page-loading"






const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "FianaceIQ - All-in-one reporting, analysis & forecasting",
  description:
    "FianaceIQ combines insightful reporting, fast cash flow forecasting and actionable financial insights into one refreshingly easy business management solution.",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="light" style={{ colorScheme: "light" }}>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} forcedTheme="light">
          <OptimisticNavigationContextProvider>
            <Providers>
              <ErrorBoundary>
                <GlobalErrorHandler />
                <PostLoginRedirect>
                  {children}
                </PostLoginRedirect>
              </ErrorBoundary>
              <StickyFeedbackButton />
              <FullPageLoading />
            </Providers>
          </OptimisticNavigationContextProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}