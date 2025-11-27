"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export default function NetSuiteInstanceErrorHandler() {
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const error = searchParams.get("error");
    const success = searchParams.get("success");

    if (success === "netsuite_connected") {
      setSuccessMessage("✅ NetSuite instance connected successfully!");
    }

    if (error) {
      switch (error) {
        case "instance_already_registered":
          setErrorMessage(
            "❌ Instance already registered by you or another user. This NetSuite entity/company/role combination is already connected to FinanceIQ."
          );
          break;
        case "missing_entity_parameter":
          setErrorMessage(
            "❌ Missing entity parameter from NetSuite. Please ensure you have proper access to the NetSuite entity/subsidiary."
          );
          break;
        case "missing_company_parameter":
          setErrorMessage(
            "❌ Missing company parameter from NetSuite. Please try the authorization process again."
          );
          break;
        case "token_storage_failed":
          const errorCode = searchParams.get("error_code");
          const errorMessage = searchParams.get("error_message");
          const operation = searchParams.get("operation");

          if (errorCode || errorMessage) {
            setErrorMessage(
              `❌ Failed to store NetSuite tokens (${
                operation || "unknown operation"
              }). Error: ${errorCode || "unknown"} - ${
                errorMessage || "No details available"
              }. Please try connecting again.`
            );
          } else {
            setErrorMessage(
              "❌ Failed to store NetSuite tokens. Please try connecting again."
            );
          }
          break;
        case "callback_failed":
          setErrorMessage(
            "❌ NetSuite callback failed. Please try the authorization process again."
          );
          break;
        case "netsuite_auth_failed":
          setErrorMessage(
            "❌ NetSuite authorization failed. Please check your permissions and try again."
          );
          break;
        default:
          setErrorMessage(`❌ An error occurred: ${error.replace(/_/g, " ")}`);
      }
    }

    // Clear messages after 10 seconds
    if (errorMessage || successMessage) {
      const timer = setTimeout(() => {
        setErrorMessage(null);
        setSuccessMessage(null);
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [searchParams, errorMessage, successMessage]);

  if (!errorMessage && !successMessage) {
    return null;
  }

  return (
    <div className="mb-4">
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md p-4">
          <p className="text-sm text-green-600 dark:text-green-400 font-medium">
            {successMessage}
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">
          <p className="text-sm text-red-600 dark:text-red-400 font-medium">
            {errorMessage}
          </p>

          {errorMessage.includes("already registered") && (
            <div className="mt-2 text-xs text-red-500">
              <p>
                <strong>Why this happens:</strong>
              </p>
              <ul className="list-disc list-inside mt-1 space-y-1">
                <li>
                  Each NetSuite entity/company/role combination can only be
                  connected once
                </li>
                <li>
                  This prevents duplicate access to the same NetSuite instance
                </li>
                <li>
                  If you believe this is an error, contact your administrator
                </li>
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
