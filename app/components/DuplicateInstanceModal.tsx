"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, X, Clock, ShieldAlert, Database } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NetSuiteErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  errorType?: string;
}

interface ErrorConfig {
  title: string;
  description: string;
  icon: React.ReactNode;
  details: string[];
  buttonText: string;
}

export default function NetSuiteErrorModal({
  isOpen,
  onClose,
  errorType = "duplicate_instance",
}: NetSuiteErrorModalProps) {
  const router = useRouter();

  const handleClose = () => {
    onClose();
    // Redirect to post-onboarding page without error params
    router.push("/post-onboarding");
  };

  const getErrorConfig = (): ErrorConfig => {
    switch (errorType) {
      case "duplicate_instance":
        return {
          title: "Instance Already Exists",
          description: "This NetSuite instance is already connected to your account.",
          icon: <AlertTriangle className="w-6 h-6 text-amber-500" />,
          details: [
            "Each NetSuite entity/company/role combination can only be connected once",
            "This prevents duplicate access to the same NetSuite instance",
            "If you believe this is an error, contact your administrator",
          ],
          buttonText: "View My Instances",
        };

      case "netsuite_auth_failed":
        return {
          title: "Authorization Denied",
          description: "NetSuite authorization was denied or failed.",
          icon: <ShieldAlert className="w-6 h-6 text-red-500" />,
          details: [
            "You may have denied access to the application in NetSuite",
            "Make sure you have the required permissions in NetSuite",
            "Try connecting again and ensure you approve all permissions",
          ],
          buttonText: "Try Again",
        };

      case "session_expired":
        return {
          title: "Session Expired",
          description: "The OAuth session has expired. Please try again.",
          icon: <Clock className="w-6 h-6 text-orange-500" />,
          details: [
            "OAuth sessions expire after 10 minutes for security",
            "You took too long to complete the authorization",
            "Please initiate the connection process again",
          ],
          buttonText: "Connect Again",
        };

      case "invalid_session":
        return {
          title: "Invalid Session",
          description: "The OAuth session is invalid or not found.",
          icon: <ShieldAlert className="w-6 h-6 text-red-500" />,
          details: [
            "The authorization session could not be verified",
            "This may happen if the session was cleared or expired",
            "Please try connecting your NetSuite account again",
          ],
          buttonText: "Try Again",
        };

      case "token_exchange_failed":
        return {
          title: "Token Exchange Failed",
          description: "Failed to exchange authorization code for access tokens.",
          icon: <Database className="w-6 h-6 text-red-500" />,
          details: [
            "The authorization code could not be exchanged for tokens",
            "This may be due to network issues or NetSuite service problems",
            "Please try connecting again in a few moments",
          ],
          buttonText: "Try Again",
        };

      case "token_storage_failed":
        return {
          title: "Storage Failed",
          description: "Failed to store NetSuite authentication tokens.",
          icon: <Database className="w-6 h-6 text-red-500" />,
          details: [
            "Unable to save your NetSuite connection to the database",
            "This may be a temporary database issue",
            "Please try connecting again or contact support if the problem persists",
          ],
          buttonText: "Try Again",
        };

      default:
        return {
          title: "Connection Error",
          description: "An error occurred while connecting to NetSuite.",
          icon: <AlertTriangle className="w-6 h-6 text-red-500" />,
          details: [
            "Something went wrong during the connection process",
            "Please try connecting again",
            "If the problem persists, contact support",
          ],
          buttonText: "Try Again",
        };
    }
  };

  const errorConfig = getErrorConfig();

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            {errorConfig.icon}
            {errorConfig.title}
          </DialogTitle>
          <DialogDescription className="text-base pt-2">
            {errorConfig.description}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <p className="text-sm text-amber-800 dark:text-amber-200 mb-3">
              <strong>What you can do:</strong>
            </p>
            <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-2 list-disc list-inside">
              {errorConfig.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button
            onClick={handleClose}
            className="bg-[#0074C7] hover:bg-[#0056a3] text-white"
          >
            {errorConfig.buttonText}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

