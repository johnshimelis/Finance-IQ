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
import { AuthProvider } from "@/app/context/AuthProvider";
import { DrawerPortalProvider } from "@/app/components/portal/DrawerPortalHost";

export function Providers({ children }: { children: ReactNode }) {
  const [isPublicReportPage, setIsPublicReportPage] = useState(false);

  useEffect(() => {
    // Check if we're on a public report page
    const pathname = window.location.pathname;
    const isPublicPage = pathname.includes("/finance-report/public/");
    setIsPublicReportPage(isPublicPage);
  }, []);

  // If it's a public report page, render without problematic providers
  if (isPublicReportPage) {
    return (
      <DateProvider>
        <LoadingProvider>
          <NetSuiteInstanceProvider>
            <AuthProvider>
              <BackgroundSyncProvider>
                <NetSuiteAuthProvider>
                  <InstanceRedirectHandler>
                    {children}
                    <LoadingSpinner />
                    <GlobalBackgroundSyncToast />
                  </InstanceRedirectHandler>
                </NetSuiteAuthProvider>
              </BackgroundSyncProvider>
            </AuthProvider>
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
            <AuthProvider>
              <BackgroundSyncProvider>
                <InstanceRedirectHandler>
                  <DrawerPortalProvider>{children}</DrawerPortalProvider>
                  <LoadingSpinner />
                  <GlobalBackgroundSyncToast />
                  <GlobalErrorMonitor />
                </InstanceRedirectHandler>
              </BackgroundSyncProvider>
            </AuthProvider>
          </NetSuiteInstanceProvider>
        </LoadingProvider>
      </DateProvider>
    </NotificationProvider>
  );
}
