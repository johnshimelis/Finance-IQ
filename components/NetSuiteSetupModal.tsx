"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Settings, ArrowRight, Shield, Key } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NetSuiteSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: "pre-connection" | "error";
  onContinue?: () => void;
}

export default function NetSuiteSetupModal({
  isOpen,
  onClose,
  mode = "pre-connection",
  onContinue,
}: NetSuiteSetupModalProps) {
  const handleContinue = () => {
    if (mode === "pre-connection" && onContinue) {
      onContinue();
    }
    onClose();
  };

  const handleReconnect = () => {
    // Redirect to NetSuite OAuth reconnection flow
    const params = new URLSearchParams({
      returnTo: "/dashboard/settings",
    });
    window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Settings className="w-6 h-6 text-[#0074C7]" />
            {mode === "error"
              ? "NetSuite Configuration Required"
              : "Before You Connect"}
          </DialogTitle>
          <DialogDescription className="text-base pt-2">
            {mode === "error"
              ? "To sync data from NetSuite, you need to enable REST Web Services and OAuth 2.0 in your NetSuite account."
              : "Before connecting your NetSuite account, please ensure REST Web Services and OAuth 2.0 are enabled in your NetSuite settings."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-4">
              Follow these steps in your NetSuite account:
            </p>
            <ol className="space-y-4 text-sm text-blue-800 dark:text-blue-200">
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold">
                  1
                </span>
                <div>
                  <strong>Setup &gt; Company Enable Features</strong>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                    Navigate to Setup in your NetSuite account, then go to
                    Company Enable Features
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold">
                  2
                </span>
                <div>
                  <strong>Go to SuiteCloud Sub Tab</strong>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                    Once in Company Enable Features, click on the SuiteCloud
                    sub-tab
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold">
                  3
                </span>
                <div>
                  <strong>
                    Under SuiteCloud Subtab, look for SuiteTalk (Web Services)
                    &gt; <span className="font-bold">REST WEB SERVICES</span>
                  </strong>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                    Find SuiteTalk (Web Services) section and enable REST WEB
                    SERVICES
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center font-semibold">
                  4
                </span>
                <div>
                  <strong>Manage Authentication:</strong>
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Key className="w-4 h-4" />
                      <span>Token Based Authentication</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Shield className="w-4 h-4" />
                      <span>OAuth 2.0</span>
                    </div>
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-2">
                    Configure either Token Based Authentication or OAuth 2.0 (we
                    recommend OAuth 2.0)
                  </p>
                </div>
              </li>
            </ol>
          </div>

          {mode === "error" && (
            <div className="mt-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Note:</strong> If you don't enable these features,
                you'll receive a 403 error when trying to sync data. After
                enabling, click "Reconnect" to try again.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {mode === "pre-connection" ? (
            <Button
              onClick={handleContinue}
              className="bg-[#0074C7] hover:bg-[#0056a3] text-white"
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleReconnect}
              className="bg-[#0074C7] hover:bg-[#0056a3] text-white"
            >
              Reconnect
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
