"use client";

import { useCallback } from "react";
import { useNotification } from "@/app/context/NotificationContext";

export function useNotificationSystem() {
  const { addNotification } = useNotification();

  const showSuccess = useCallback(
    (
      title: string,
      message: string,
      action?: { label: string; onClick: () => void }
    ) => {
      addNotification("success", title, message, action, "system");
    },
    [addNotification]
  );

  const showInfo = useCallback(
    (
      title: string,
      message: string,
      action?: { label: string; onClick: () => void }
    ) => {
      addNotification("info", title, message, action, "system");
    },
    [addNotification]
  );

  const showWarning = useCallback(
    (
      title: string,
      message: string,
      action?: { label: string; onClick: () => void }
    ) => {
      addNotification("warning", title, message, action, "system");
    },
    [addNotification]
  );

  const showError = useCallback(
    (
      title: string,
      message: string,
      action?: { label: string; onClick: () => void }
    ) => {
      addNotification("error", title, message, action, "system");
    },
    [addNotification]
  );

  // Enhanced NetSuite error handling with better categorization
  const showNetSuiteError = useCallback(
    (error: string, source?: string) => {
      if (error.includes("NetSuite token refresh failed")) {
        addNotification(
          "error",
          "🔐 NetSuite Connection Issue",
          "Your NetSuite session has expired. Please reconnect your NetSuite account to continue.",
          {
            label: "Reconnect",
            onClick: () => {
              const params = new URLSearchParams({
                returnTo: window.location.pathname,
              });
              window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
            },
          },
          "netsuite",
          source || "netsuite"
        );
      } else if (error.includes("NetSuite authorization expired")) {
        addNotification(
          "error",
          "⚠️ NetSuite Authorization Expired",
          "Your NetSuite authorization has expired. Please re-authenticate to access your data.",
          {
            label: "Reconnect",
            onClick: () => {
              const params = new URLSearchParams({
                returnTo: window.location.pathname,
              });
              window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
            },
          },
          "netsuite",
          source || "netsuite"
        );
      } else if (error.includes("NetSuite authentication required")) {
        addNotification(
          "warning",
          "🔗 NetSuite Not Connected",
          "Please connect your NetSuite account to access financial data.",
          {
            label: "Connect NetSuite",
            onClick: () => {
              const params = new URLSearchParams({
                returnTo: window.location.pathname,
              });
              window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
            },
          },
          "netsuite",
          source || "netsuite"
        );
      } else if (error.includes("User authentication required")) {
        addNotification(
          "error",
          "🔒 Authentication Required",
          "Please log in to access your financial data.",
          {
            label: "Login",
            onClick: () => {
              window.location.href = "/log-in";
            },
          },
          "auth",
          source || "auth"
        );
      } else if (
        error.includes("No data found") ||
        error.includes("No financial data")
      ) {
        addNotification(
          "warning",
          "📊 No Data Available",
          "No financial data found for the selected period. Please sync your data from NetSuite.",
          {
            label: "Sync Data",
            onClick: () => {
              window.location.href = "/dashboard/settings?tab=source";
            },
          },
          "data",
          source || "data"
        );
      } else if (
        error.includes("Failed to fetch") ||
        error.includes("network") ||
        error.includes("Network Error")
      ) {
        addNotification(
          "error",
          "🌐 Network Connection Error",
          "Network connection issue. Please check your internet connection and try again.",
          {
            label: "Retry",
            onClick: () => {
              window.location.reload();
            },
          },
          "network",
          source || "network"
        );
      } else if (
        error.includes("API") ||
        error.includes("endpoint") ||
        error.includes("server")
      ) {
        addNotification(
          "error",
          "📡 API Error",
          `API request failed: ${error}`,
          {
            label: "Retry",
            onClick: () => {
              window.location.reload();
            },
          },
          "data",
          source || "api"
        );
      } else {
        addNotification(
          "error",
          "❌ NetSuite Error",
          `NetSuite operation failed: ${error}`,
          {
            label: "View Details",
            onClick: () => {
              console.error("NetSuite Error Details:", error);
            },
          },
          "netsuite",
          source || "netsuite"
        );
      }
    },
    [addNotification]
  );

  // Data fetching error handling
  const showDataFetchError = useCallback(
    (error: string, operation?: string, source?: string) => {
      if (error.includes("permission") || error.includes("access denied")) {
        addNotification(
          "error",
          "🚫 Access Denied",
          "You don't have permission to access this data. Please contact your administrator.",
          {
            label: "Contact Admin",
            onClick: () => {
              window.location.href = "/dashboard/settings";
            },
          },
          "auth",
          source || "data"
        );
      } else if (
        error.includes("timeout") ||
        error.includes("request timeout")
      ) {
        addNotification(
          "warning",
          "⏰ Request Timeout",
          "The request is taking longer than expected. Please try again.",
          {
            label: "Retry",
            onClick: () => {
              window.location.reload();
            },
          },
          "data",
          source || "data"
        );
      } else if (
        error.includes("rate limit") ||
        error.includes("too many requests")
      ) {
        addNotification(
          "warning",
          "🚦 Too Many Requests",
          "You're making requests too quickly. Please wait a moment and try again.",
          {
            label: "Wait & Retry",
            onClick: () => {
              setTimeout(() => window.location.reload(), 5000);
            },
          },
          "system",
          source || "data"
        );
      } else if (
        error.includes("saved-boards") ||
        error.includes("saved-reports")
      ) {
        addNotification(
          "error",
          "📊 Data Loading Issue",
          "We had trouble loading your saved data. Please try refreshing the page.",
          {
            label: "Refresh",
            onClick: () => {
              window.location.reload();
            },
          },
          "data",
          source || "data"
        );
      } else if (
        error.includes("financial-data") ||
        error.includes("financial")
      ) {
        addNotification(
          "error",
          "📊 Financial Data Issue",
          "We had trouble loading your financial data. Please try again.",
          {
            label: "Retry",
            onClick: () => {
              window.location.reload();
            },
          },
          "data",
          source || "data"
        );
      } else {
        addNotification(
          "error",
          "📊 Data Loading Issue",
          "We had trouble loading your data. Please try again.",
          {
            label: "Retry",
            onClick: () => {
              window.location.reload();
            },
          },
          "data",
          source || "data"
        );
      }
    },
    [addNotification]
  );

  // Connection status monitoring
  const showConnectionStatus = useCallback(
    (status: "connected" | "disconnected" | "error", instance?: string) => {
      switch (status) {
        case "connected":
          addNotification(
            "success",
            "✅ NetSuite Connected",
            `Successfully connected to ${instance || "NetSuite"}`,
            undefined,
            "netsuite",
            "connection"
          );
          break;
        case "disconnected":
          addNotification(
            "warning",
            "🔌 NetSuite Disconnected",
            `Disconnected from ${
              instance || "NetSuite"
            }. Please reconnect to continue.`,
            {
              label: "Reconnect",
              onClick: () => {
                window.location.href = "/dashboard/settings?tab=netsuite";
              },
            },
            "netsuite",
            "connection"
          );
          break;
        case "error":
          addNotification(
            "error",
            "❌ Connection Failed",
            `Failed to connect to ${
              instance || "NetSuite"
            }. Please check your credentials and try again.`,
            {
              label: "Check Settings",
              onClick: () => {
                window.location.href = "/dashboard/settings?tab=netsuite";
              },
            },
            "netsuite",
            "connection"
          );
          break;
      }
    },
    [addNotification]
  );

  // Background sync notifications
  const showSyncStatus = useCallback(
    (
      status: "started" | "completed" | "failed" | "progress",
      details?: any
    ) => {
      switch (status) {
        case "started":
          addNotification(
            "info",
            "🔄 Sync Started",
            "Background data synchronization has started. This may take several minutes.",
            undefined,
            "system",
            "sync"
          );
          break;
        case "completed":
          addNotification(
            "success",
            "✅ Sync Completed",
            `Data synchronization completed successfully. ${
              details?.count || ""
            } records processed.`,
            undefined,
            "system",
            "sync"
          );
          break;
        case "failed":
          addNotification(
            "error",
            "❌ Sync Failed",
            `Data synchronization failed: ${details?.error || "Unknown error"}`,
            {
              label: "Retry Sync",
              onClick: () => {
                window.location.href = "/dashboard/settings?tab=source";
              },
            },
            "system",
            "sync"
          );
          break;
        case "progress":
          addNotification(
            "info",
            "📊 Sync Progress",
            `Syncing data: ${details?.current || 0}/${
              details?.total || 0
            } completed`,
            undefined,
            "system",
            "sync"
          );
          break;
      }
    },
    [addNotification]
  );

  // System health notifications
  const showSystemHealth = useCallback(
    (status: "healthy" | "warning" | "critical", message: string) => {
      switch (status) {
        case "healthy":
          addNotification(
            "success",
            "🟢 System Healthy",
            message,
            undefined,
            "system",
            "health"
          );
          break;
        case "warning":
          addNotification(
            "warning",
            "🟡 System Warning",
            message,
            {
              label: "View Details",
              onClick: () => {
                console.warn("System Warning:", message);
              },
            },
            "system",
            "health"
          );
          break;
        case "critical":
          addNotification(
            "error",
            "🔴 System Critical",
            message,
            {
              label: "Contact Support",
              onClick: () => {
                window.location.href = "/dashboard/settings?tab=support";
              },
            },
            "system",
            "health"
          );
          break;
      }
    },
    [addNotification]
  );

  // Generic error handler for any type of error
  const showGenericError = useCallback(
    (error: any, context?: string, source?: string) => {
      let title = "❌ Error Occurred";
      let message = "An unexpected error occurred";
      let category:
        | "netsuite"
        | "data"
        | "auth"
        | "network"
        | "system"
        | "general" = "general";

      if (error instanceof Error) {
        message = error.message;

        // Categorize based on error message
        if (
          error.message.includes("NetSuite") ||
          error.message.includes("netsuite")
        ) {
          category = "netsuite";
          title = "🔗 NetSuite Error";
        } else if (
          error.message.includes("fetch") ||
          error.message.includes("network")
        ) {
          category = "network";
          title = "🌐 Network Error";
        } else if (
          error.message.includes("auth") ||
          error.message.includes("token")
        ) {
          category = "auth";
          title = "🔒 Authentication Error";
        } else if (
          error.message.includes("data") ||
          error.message.includes("API")
        ) {
          category = "data";
          title = "📊 Data Error";
        }
      } else if (typeof error === "string") {
        message = error;
      }

      if (context) {
        title = `${title} - ${context}`;
      }

      addNotification(
        "error",
        title,
        message,
        {
          label: "View Details",
          onClick: () => {
            console.error("Error Details:", { error, context, source });
          },
        },
        category,
        source || "system"
      );
    },
    [addNotification]
  );

  return {
    showSuccess,
    showInfo,
    showWarning,
    showError,
    showNetSuiteError,
    showDataFetchError,
    showConnectionStatus,
    showSyncStatus,
    showSystemHealth,
    showGenericError,
  };
}
