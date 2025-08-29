"use client";

import { LoadingProvider } from "@/app/context/LoadingContext";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";
import { NetSuiteInstanceProvider } from "@/app/context/NetSuiteInstanceContext";
import { InstanceRedirectHandler } from "@/app/components/InstanceRedirectHandler";
import { ReactNode, useEffect, useState } from "react";
import { BackgroundSyncProvider } from "@/app/context/BackgroundSyncContext";
import { GlobalBackgroundSyncToast } from "@/app/components/GlobalBackgroundSyncToast";
import { NotificationProvider } from "@/app/context/NotificationContext";
import { DateProvider } from "@/app/context/DateContext";
import { GlobalErrorMonitor } from "@/app/components/GlobalErrorMonitor";
import { NetSuiteAuthProvider } from "@/app/context/NetSuiteAuthContext";

export function Providers({ children }: { children: ReactNode }) {
  const [isPublicReportPage, setIsPublicReportPage] = useState(false);

  useEffect(() => {
    // Check if we're on a public report page
    const pathname = window.location.pathname;
    const isPublicPage = pathname.includes('/finance-report/public/');
    setIsPublicReportPage(isPublicPage);
  }, []);

  // If it's a public report page, render without problematic providers
  if (isPublicReportPage) {
    return (
      <DateProvider>
        <LoadingProvider>
          <NetSuiteInstanceProvider>
            <BackgroundSyncProvider>
              <NetSuiteAuthProvider>
                <InstanceRedirectHandler>
                  {children}
                  <LoadingSpinner />
                  <GlobalBackgroundSyncToast />
                </InstanceRedirectHandler>
              </NetSuiteAuthProvider>
            </BackgroundSyncProvider>
          </NetSuiteInstanceProvider>
        </LoadingProvider>
      </DateProvider>
    );
  }

  // For all other pages, render with full providers
  return (
    <NotificationProvider>
      <DateProvider>
        <LoadingProvider>
          <NetSuiteInstanceProvider>
            <BackgroundSyncProvider>
              <InstanceRedirectHandler>
                {children}
                <LoadingSpinner />
                <GlobalBackgroundSyncToast />
                <GlobalErrorMonitor />
              </InstanceRedirectHandler>
            </BackgroundSyncProvider>
          </NetSuiteInstanceProvider>
        </LoadingProvider>
      </DateProvider>
    </NotificationProvider>
  );
}