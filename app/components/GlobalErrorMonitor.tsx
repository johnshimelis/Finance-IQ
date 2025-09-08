"use client";

import { useEffect, useRef, useCallback } from "react";
import { useNotification } from "../context/NotificationContext";
import { useNetSuiteInstance } from "../context/NetSuiteInstanceContext";

interface ErrorDetails {
  message: string;
  stack?: string;
  type: "error" | "warning" | "info";
  source: string;
  timestamp: Date;
  context?: string;
}

export function GlobalErrorMonitor() {
  const { addNotification } = useNotification();
  const { selectedInstance } = useNetSuiteInstance();
  const errorCount = useRef(0);
  const lastErrorTime = useRef(0);

  // Function to categorize and send errors to notification system
  const sendErrorToNotification = useCallback(
    (error: ErrorDetails) => {
      // Prevent spam by limiting error notifications
      const now = Date.now();
      if (now - lastErrorTime.current < 5000) {
        // 5 second cooldown
        return;
      }
      lastErrorTime.current = now;

      let type: "error" | "warning" | "info" = error.type;
      let title = "Something went wrong";
      let message = "We encountered an issue. Please try again.";
      let category:
        | "netsuite"
        | "data"
        | "auth"
        | "network"
        | "system"
        | "general" = "general";
      let action;

      // Categorize errors and provide user-friendly messages
      if (
        error.message.includes("NetSuite") ||
        error.message.includes("netsuite") ||
        error.message.includes("🔗")
      ) {
        category = "netsuite";
        title = "🔗 NetSuite Connection Issue";
        message = "There was a problem with your NetSuite connection.";

        if (error.message.includes("token") || error.message.includes("auth")) {
          action = {
            label: "Reconnect",
            onClick: () => {
              window.location.href = "/dashboard/settings?tab=netsuite";
            },
          };
        }
      } else if (
        error.message.includes("fetch") ||
        error.message.includes("network") ||
        error.message.includes("🌐")
      ) {
        category = "network";
        title = "🌐 Connection Problem";
        message =
          "Unable to connect to our servers. Please check your internet connection.";
        action = {
          label: "Retry",
          onClick: () => {
            window.location.reload();
          },
        };
      } else if (
        error.message.includes("auth") ||
        error.message.includes("token") ||
        error.message.includes("🔒")
      ) {
        category = "auth";
        title = "🔒 Authentication Required";
        message = "Please log in to continue using the application.";
        action = {
          label: "Login",
          onClick: () => {
            window.location.href = "/log-in";
          },
        };
      } else if (
        error.message.includes("saved-boards") ||
        error.message.includes("saved-reports")
      ) {
        category = "data";
        title = "📊 Data Loading Issue";
        message =
          "We had trouble loading your saved data. Please try refreshing the page.";
        action = {
          label: "Refresh",
          onClick: () => {
            window.location.reload();
          },
        };
      } else if (
        error.message.includes("financial-data") ||
        error.message.includes("financial")
      ) {
        category = "data";
        title = "📊 Financial Data Issue";
        message =
          "We had trouble loading your financial data. Please try again.";
        action = {
          label: "Retry",
          onClick: () => {
            window.location.reload();
          },
        };
      } else if (
        error.message.includes("data") ||
        error.message.includes("API") ||
        error.message.includes("📊")
      ) {
        category = "data";
        title = "📊 Data Loading Issue";
        message = "We had trouble loading your data. Please try again.";
        action = {
          label: "Retry",
          onClick: () => {
            window.location.reload();
          },
        };
      } else if (
        error.message.includes("permission") ||
        error.message.includes("access denied")
      ) {
        category = "auth";
        title = "🚫 Access Denied";
        message = "You don't have permission to access this feature.";
        action = {
          label: "Contact Support",
          onClick: () => {
            window.location.href = "/dashboard/settings";
          },
        };
      } else if (
        error.message.includes("timeout") ||
        error.message.includes("request timeout")
      ) {
        category = "data";
        title = "⏰ Request Timeout";
        message =
          "The request is taking longer than expected. Please try again.";
        action = {
          label: "Retry",
          onClick: () => {
            window.location.reload();
          },
        };
      } else if (
        error.message.includes("rate limit") ||
        error.message.includes("too many requests")
      ) {
        category = "system";
        title = "🚦 Too Many Requests";
        message =
          "You're making requests too quickly. Please wait a moment and try again.";
        action = {
          label: "Wait & Retry",
          onClick: () => {
            setTimeout(() => window.location.reload(), 5000);
          },
        };
      } else {
        // Generic error for unknown issues
        category = "general";
        title = "⚠️ Something went wrong";
        message =
          "We encountered an unexpected issue. Please try refreshing the page.";
        action = {
          label: "Refresh",
          onClick: () => {
            window.location.reload();
          },
        };
      }

      // Don't expose technical context details to users
      addNotification(type, title, message, action, category, error.source);
    },
    [addNotification]
  );

  useEffect(() => {
    // Monitor console errors
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;

    console.error = (...args) => {
      originalConsoleError.apply(console, args);

      const errorMessage = args
        .map((arg) =>
          typeof arg === "string"
            ? arg
            : arg?.message || arg?.toString() || "Unknown error"
        )
        .join(" ");

      // Handle NetSuite errors gracefully as notifications instead of errors
      if (
        errorMessage.includes("NetSuite") ||
        errorMessage.includes("netsuite")
      ) {
        // Don't treat NetSuite errors as critical errors - show as friendly notifications
        if (
          errorMessage.includes("token refresh failed") ||
          errorMessage.includes("re-authenticate")
        ) {
          const instanceName = selectedInstance
            ? `${selectedInstance.netsuite_company} (${selectedInstance.netsuite_role})`
            : "NetSuite";
          addNotification(
            "warning",
            "🔐 NetSuite Connection Issue",
            `Your ${instanceName} session has expired. Please reconnect to continue accessing your data.`,
            {
              label: "Reconnect NetSuite",
              onClick: () => {
                // Pass instance information for targeted reconnection
                const params = new URLSearchParams({
                  returnTo: window.location.pathname,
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
        } else if (
          errorMessage.includes("authorization expired") ||
          errorMessage.includes("authentication required")
        ) {
          const instanceName = selectedInstance
            ? `${selectedInstance.netsuite_company} (${selectedInstance.netsuite_role})`
            : "NetSuite";
          addNotification(
            "warning",
            "⚠️ NetSuite Authorization Needed",
            `Please reconnect your ${instanceName} account to access your financial data.`,
            {
              label: "Connect NetSuite",
              onClick: () => {
                // Pass instance information for targeted reconnection
                const params = new URLSearchParams({
                  returnTo: window.location.pathname,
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
        } else {
          // Generic NetSuite notification
          const instanceName = selectedInstance
            ? `${selectedInstance.netsuite_company} (${selectedInstance.netsuite_role})`
            : "NetSuite";
          addNotification(
            "info",
            "🔗 NetSuite Notice",
            `${instanceName} connection needs attention. Please reconnect your account.`,
            {
              label: "Reconnect NetSuite",
              onClick: () => {
                // Pass instance information for targeted reconnection
                const params = new URLSearchParams({
                  returnTo: window.location.pathname,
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
        }
      } else if (
        errorMessage.includes("fetch") ||
        errorMessage.includes("API")
      ) {
        // Only show non-NetSuite API errors as actual errors
        sendErrorToNotification({
          message: errorMessage,
          type: "error",
          source: "console",
          timestamp: new Date(),
          context: "Console Error",
        });
      }
    };

    console.warn = (...args) => {
      originalConsoleWarn.apply(console, args);

      const warningMessage = args
        .map((arg) =>
          typeof arg === "string"
            ? arg
            : arg?.message || arg?.toString() || "Unknown warning"
        )
        .join(" ");

      // Handle NetSuite warnings gracefully as notifications
      if (
        warningMessage.includes("NetSuite") ||
        warningMessage.includes("netsuite")
      ) {
        addNotification(
          "info",
          "🔗 NetSuite Notice",
          "NetSuite connection needs attention. Please reconnect your account.",
          {
            label: "Reconnect NetSuite",
            onClick: () => {
              window.location.href = "/api/auth/netsuite/authorize";
            },
          },
          "netsuite",
          "netsuite"
        );
      } else if (
        warningMessage.includes("fetch") ||
        warningMessage.includes("API")
      ) {
        // Only show non-NetSuite API warnings as actual warnings
        sendErrorToNotification({
          message: warningMessage,
          type: "warning",
          source: "console",
          timestamp: new Date(),
          context: "Console Warning",
        });
      }
    };

    // Monitor fetch errors
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);

        // Check for error responses
        if (!response.ok) {
          const errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          const url =
            typeof args[0] === "string" ? args[0] : (args[0] as Request).url;

          // Handle NetSuite API errors gracefully
          if (url.includes("netsuite")) {
            addNotification(
              "warning",
              "🔗 NetSuite Connection Issue",
              "NetSuite API request failed. Please reconnect your account.",
              {
                label: "Reconnect NetSuite",
                onClick: () => {
                  window.location.href = "/api/auth/netsuite/authorize";
                },
              },
              "netsuite",
              "netsuite"
            );
          } else if (url.includes("api")) {
            // Only show non-NetSuite API errors as actual errors
            sendErrorToNotification({
              message: `API request failed: ${url}`,
              type: "error",
              source: "fetch",
              timestamp: new Date(),
              context: "API Request",
            });
          }
        }

        return response;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Fetch failed";
        const url =
          typeof args[0] === "string" ? args[0] : (args[0] as Request).url;

        // Handle NetSuite fetch errors gracefully
        if (url.includes("netsuite")) {
          addNotification(
            "warning",
            "🔗 NetSuite Connection Issue",
            "NetSuite connection failed. Please reconnect your account.",
            {
              label: "Reconnect NetSuite",
              onClick: () => {
                window.location.href = "/api/auth/netsuite/authorize";
              },
            },
            "netsuite",
            "netsuite"
          );
        } else if (url.includes("api") && !url.includes("financial-data")) {
          // Only show non-NetSuite API errors as actual errors
          sendErrorToNotification({
            message: `API request failed: ${url}`,
            type: "error",
            source: "fetch",
            timestamp: new Date(),
            context: "API Request",
          });
        }

        throw error;
      }
    };

    // XMLHttpRequest monitoring removed to avoid type conflicts
    // NetSuite errors are handled through fetch and console error monitoring

    // Monitor unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      if (
        errorMessage.includes("NetSuite") ||
        errorMessage.includes("fetch") ||
        errorMessage.includes("API")
      ) {
        sendErrorToNotification({
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined,
          type: "error",
          source: "promise",
          timestamp: new Date(),
          context: "Unhandled Promise Rejection",
        });
      }
    };

    // Monitor general errors
    const handleError = (event: ErrorEvent) => {
      const error = event.error;
      const errorMessage =
        error instanceof Error ? error.message : event.message;

      if (
        errorMessage.includes("NetSuite") ||
        errorMessage.includes("fetch") ||
        errorMessage.includes("API")
      ) {
        sendErrorToNotification({
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined,
          type: "error",
          source: "global",
          timestamp: new Date(),
          context: "Global Error",
        });
      }
    };

    // Monitor network status changes
    const handleOnline = () => {
      addNotification(
        "success",
        "🌐 Network Connected",
        "Internet connection restored",
        undefined,
        "network",
        "network"
      );
    };

    const handleOffline = () => {
      addNotification(
        "warning",
        "🌐 Network Disconnected",
        "Internet connection lost. Some features may not work properly.",
        undefined,
        "network",
        "network"
      );
    };

    // Add event listeners
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Monitor NetSuite connection status
    const checkNetSuiteConnection = () => {
      // This would integrate with your NetSuite connection monitoring
      // For now, we'll just monitor for any NetSuite-related errors
    };

    // Set up periodic connection checks
    const connectionCheckInterval = setInterval(checkNetSuiteConnection, 30000); // Check every 30 seconds

    // Cleanup function
    return () => {
      // Restore original functions
      console.error = originalConsoleError;
      console.warn = originalConsoleWarn;
      window.fetch = originalFetch;

      // Remove event listeners
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
      window.removeEventListener("error", handleError);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);

      // Clear intervals
      clearInterval(connectionCheckInterval);
    };
  }, [sendErrorToNotification]);

  // This component doesn't render anything
  return null;
}
