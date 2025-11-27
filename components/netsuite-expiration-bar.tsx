"use client";

import { useState, useEffect } from "react";
import { Clock, AlertTriangle, X } from "lucide-react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useNotification } from "@/app/context/NotificationContext";
import { createClient } from "@/utils/supabase/client";
import { usePathname } from "next/navigation";

interface TokenData {
  refresh_token_issued_at: string;
  netsuite_company: string;
  netsuite_role: string;
}

export default function NetSuiteExpirationBar() {
  const { selectedInstance } = useNetSuiteInstance();
  const { addNotification } = useNotification();
  const pathname = usePathname();
  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Determine the best return URL based on current page
  const getReturnUrl = () => {
    // If we're already on settings, stay there
    if (pathname?.includes("/dashboard/settings")) {
      return "/dashboard/settings";
    }
    // If we're on finance reports, go to settings for data sync
    if (pathname?.includes("/finance-report")) {
      return "/dashboard/finance-report";
    }
    // If we're on dashboard, go to settings
    if (pathname?.includes("/dashboard")) {
      return "/dashboard";
    }
    // Default to settings for data export
    return "/dashboard/settings";
  };

  useEffect(() => {
    if (!selectedInstance) {
      setIsVisible(false);
      setIsLoading(false);
      return;
    }

    if (selectedInstance.id === "demo-instance") {
      setIsVisible(false);
      setIsLoading(false);
      return;
    }

    const checkTokenExpiration = async () => {
      try {
        setIsLoading(true);
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsLoading(false);
          return;
        }

        const { data: tokenData, error } = await supabase
          .from("user_netsuite_tokens")
          .select("refresh_token_issued_at, netsuite_company, netsuite_role")
          .eq("id", selectedInstance.id)
          .eq("user_id", user.id)
          .single();

        if (error || !tokenData || !tokenData.refresh_token_issued_at) {
          setIsVisible(false);
          setIsLoading(false);
          return;
        }

        // Calculate refresh token expiry (7 days from refresh_token_issued_at)
        const refreshTokenIssuedAt = new Date(
          tokenData.refresh_token_issued_at
        ).getTime();
        const refreshTokenExpiry =
          refreshTokenIssuedAt + 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
        const currentTime = Date.now();
        const timeRemaining = refreshTokenExpiry - currentTime;

        console.log("refreshTokenIssuedAt", new Date(refreshTokenIssuedAt));
        console.log("refreshTokenExpiry", new Date(refreshTokenExpiry));
        console.log("currentTime", new Date(currentTime));
        console.log("timeRemaining", timeRemaining);

        if (timeRemaining <= 0) {
          // Token is expired - always show red
          setIsExpiringSoon(true);
          setIsVisible(true);
          setTimeLeft("EXPIRED");
          setIsLoading(false);

          // Add notification for expired token
          const instanceName = `${tokenData.netsuite_company} (${tokenData.netsuite_role})`;
          addNotification(
            "error",
            "🚨 NetSuite Token Expired",
            `Your ${instanceName} connection has expired. Please reconnect immediately.`,
            {
              label: "Reconnect Now",
              onClick: () => {
                // Pass the selected instance information to ensure correct reconnection
                const params = new URLSearchParams({
                  returnTo: getReturnUrl(),
                  instanceId: selectedInstance?.id || "",
                  instanceCompany: selectedInstance?.netsuite_company || "",
                  instanceEntity: selectedInstance?.netsuite_entity || "",
                  instanceRole: selectedInstance?.netsuite_role || "",
                });
                window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
              },
            },
            "netsuite",
            "netsuite",
            selectedInstance?.id
          );
          return;
        }

        // Always show the banner
        setIsVisible(true);

        // Show warning if less than 1 day remaining (24 hours)
        if (timeRemaining <= 24 * 60 * 60 * 1000) {
          setIsExpiringSoon(true);
        } else {
          setIsExpiringSoon(false);
        }

        // Format time remaining
        const days = Math.floor(timeRemaining / (24 * 60 * 60 * 1000));
        const hours = Math.floor(
          (timeRemaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
        );
        const minutes = Math.floor(
          (timeRemaining % (60 * 60 * 1000)) / (60 * 1000)
        );

        let timeString = "";
        if (days > 0) {
          timeString = `${days} day${days === 1 ? "" : "s"}`;
        } else if (hours > 0) {
          timeString = `${hours} hour${hours === 1 ? "" : "s"}`;
        } else {
          timeString = `${minutes} minute${minutes === 1 ? "" : "s"}`;
        }

        setTimeLeft(timeString);
        setIsLoading(false);
      } catch (error) {
        console.error("Error checking token expiration:", error);
        setIsVisible(false);
        setIsLoading(false);
      }
    };

    checkTokenExpiration();

    // Check every minute
    const interval = setInterval(checkTokenExpiration, 60000);

    return () => clearInterval(interval);
  }, [selectedInstance]);

  // Update CSS custom property when NetSuite bar visibility changes
  useEffect(() => {
    const root = document.documentElement;
    if (isVisible && !isLoading && timeLeft && selectedInstance) {
      // NetSuite bar is visible - update navbar height
      root.style.setProperty("--navbar-height", "104px"); // 56px navbar + 48px NetSuite bar

      // Update for mobile
      const updateForMobile = () => {
        if (window.innerWidth <= 768) {
          root.style.setProperty("--navbar-height", "136px"); // 56px navbar + 80px NetSuite bar on mobile
        } else {
          root.style.setProperty("--navbar-height", "104px"); // 56px navbar + 48px NetSuite bar on desktop
        }
      };

      updateForMobile();
      window.addEventListener("resize", updateForMobile);

      return () => {
        window.removeEventListener("resize", updateForMobile);
        // Reset to default when component unmounts or becomes invisible
        root.style.setProperty("--navbar-height", "56px");
      };
    } else {
      // NetSuite bar is not visible - reset to default
      root.style.setProperty("--navbar-height", "56px");
    }
  }, [isVisible, isLoading, timeLeft, selectedInstance]);

  // Don't show anything while loading or if not visible
  if (isLoading || !isVisible || !timeLeft || !selectedInstance) {
    return null;
  }

  const instanceName = `${selectedInstance?.netsuite_company} (${selectedInstance?.netsuite_role})`;
  const isExpired = timeLeft === "EXPIRED";

  return (
    <div
      className={`w-full text-white py-2 md:py-3 px-3 md:px-4 ${
        isExpired || isExpiringSoon
          ? "bg-gradient-to-r from-red-600 to-red-700"
          : "bg-gradient-to-r from-blue-500 to-blue-600"
      }`}
    >
      {/* Mobile Layout */}
      <div className="md:hidden text-center text-sm">
        <div className="flex items-center justify-center mb-1">
          {isExpired || isExpiringSoon ? (
            <AlertTriangle className="w-3 h-3 mr-1 text-yellow-200" />
          ) : (
            <Clock className="w-3 h-3 mr-1 text-blue-200" />
          )}
          <span className="font-medium">
            {isExpired ? "🚨" : isExpiringSoon ? "⚠️" : "⏰"} {instanceName}{" "}
            {isExpired ? "has expired" : `expires in ${timeLeft}`}
          </span>
        </div>
        <div className="text-xs opacity-90">
          {isExpired
            ? "Your NetSuite connection has expired. Please reconnect immediately"
            : isExpiringSoon
            ? "Please reconnect your NetSuite account to avoid service interruption"
            : "Your NetSuite connection will expire soon"}
        </div>
        <a
          href={`/api/auth/netsuite/authorize?${new URLSearchParams({
            returnTo: getReturnUrl(),
            instanceId: selectedInstance?.id || "",
            instanceCompany: selectedInstance?.netsuite_company || "",
            instanceEntity: selectedInstance?.netsuite_entity || "",
            instanceRole: selectedInstance?.netsuite_role || "",
          }).toString()}`}
          className="inline-flex items-center text-white hover:text-yellow-200 transition-colors font-medium text-sm mt-1"
        >
          Reconnect Now
        </a>
      </div>

      {/* Desktop Layout */}
      <div className="hidden md:flex container mx-auto justify-between items-center text-sm md:text-base">
        <div className="flex-1"></div>
        <div className="text-center flex items-center justify-center">
          {isExpired || isExpiringSoon ? (
            <AlertTriangle className="w-4 h-4 mr-2 text-yellow-200" />
          ) : (
            <Clock className="w-4 h-4 mr-2 text-blue-200" />
          )}
          <span className="font-medium">
            {isExpired ? "🚨" : isExpiringSoon ? "⚠️" : "⏰"} Your{" "}
            {instanceName} NetSuite Instance{" "}
            {isExpired ? "has expired" : `expires in ${timeLeft}`}
            {isExpired && " — Please reconnect immediately to restore service"}
            {isExpiringSoon &&
              !isExpired &&
              " — Please reconnect to avoid service interruption"}
          </span>
        </div>
        <div className="flex-1 flex justify-end">
          <a
            href={`/api/auth/netsuite/authorize?${new URLSearchParams({
              returnTo: getReturnUrl(),
              instanceId: selectedInstance?.id || "",
              instanceCompany: selectedInstance?.netsuite_company || "",
              instanceEntity: selectedInstance?.netsuite_entity || "",
              instanceRole: selectedInstance?.netsuite_role || "",
            }).toString()}`}
            className="flex items-center text-white hover:text-yellow-200 transition-colors font-medium"
          >
            Reconnect Now
          </a>
        </div>
      </div>
    </div>
  );
}
