import type React from "react";
import type { Metadata } from "next";
// Removed Google Fonts import to avoid network timeout issues
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Providers } from "@/app/providers";
import { StickyFeedbackButton } from "@/components/ui/sticky-feedback-button";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GlobalErrorHandler } from "@/components/GlobalErrorHandler";
import { OptimisticNavigationContextProvider } from "@/app/context/OptimisticNavigationContext";
import { PageProvider } from "@/app/context/PageContext";
import PostLoginRedirect from "@/app/components/PostLoginRedirect";
import { FullPageLoading } from "@/components/ui/full-page-loading";
import { ClientThemeProvider } from "@/components/client-theme-provider";
import { GlobalNavigationHandler } from "@/app/components/GlobalNavigationHandler";

// Use system fonts instead of Google Fonts to avoid network issues
const inter = {
  className: 'font-sans'
};

export const metadata: Metadata = {
  title: "FianaceIQ - All-in-one reporting, analysis & forecasting",
  description:
    "FianaceIQ combines insightful reporting, fast cash flow forecasting and actionable financial insights into one refreshingly easy business management solution.",
  generator: "v0.dev",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ClientThemeProvider>
          <OptimisticNavigationContextProvider>
            <PageProvider>
              <Providers>
                <ErrorBoundary>
                  <GlobalErrorHandler />
                  <GlobalNavigationHandler />
                  <PostLoginRedirect>{children}</PostLoginRedirect>
                </ErrorBoundary>
                <StickyFeedbackButton />
                <FullPageLoading />
              </Providers>
            </PageProvider>
          </OptimisticNavigationContextProvider>
        </ClientThemeProvider>
      </body>
    </html>
  );
}
