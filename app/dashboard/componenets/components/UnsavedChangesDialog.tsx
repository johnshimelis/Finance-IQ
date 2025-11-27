"use client";

import React, { useState } from "react";
import { AlertTriangle, Save, X, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface UnsavedChangesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  onDiscard: () => void;
  pendingPath?: string;
}

export function UnsavedChangesDialog({
  isOpen,
  onClose,
  onSave,
  onDiscard,
  pendingPath,
}: UnsavedChangesDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave();
      onClose();
    } catch (error) {
      console.error("Failed to save:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    onDiscard();
    onClose();
  };

  const getDestinationName = (path: string) => {
    const pathMap: { [key: string]: string } = {
      "/dashboard": "Analysis",
      "/dashboard/board": "Dashboard",
      "/dashboard/tables": "Tables",
      "/dashboard/settings": "Settings",
      "/dashboard/finance-report": "Reports",
      "/dashboard/forecast": "Forecast",
      "/dashboard/budget": "Budget",
    };
    return pathMap[path] || "another section";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-w-[95vw] max-h-[90vh] overflow-hidden min-h-[300px] min-w-[600px]">
        <div className="flex flex-col max-h-full">
          <DialogHeader className="space-y-3 flex-shrink-0">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Unsaved Changes
                </DialogTitle>
                <DialogDescription className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  You have unsaved changes. You need to save or discard them
                  before you navigate away.
                </DialogDescription>
              </div>
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
              <div className="flex items-start space-x-2">
                <div className="flex-shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-amber-800 dark:text-amber-200 break-words">
                    <span className="font-medium">
                      What would you like to do
                    </span>{" "}
                    before navigating to{" "}
                    <span className="font-semibold text-amber-900 dark:text-amber-100 bg-amber-100 dark:bg-amber-800/30 px-1.5 py-0.5 rounded text-xs">
                      {pendingPath
                        ? getDestinationName(pendingPath)
                        : "another section"}
                    </span>
                    ?
                  </p>
                </div>
              </div>
            </div>
          </DialogHeader>

          <DialogFooter className="flex-col sm:flex-row gap-2 pt-4 flex-shrink-0 w-full flex items-center justify-center">
            <div className="flex flex-col sm:flex-row gap-2 w-full justify-center items-center">
              <Button
                variant="outline"
                onClick={onClose}
                className="w-full sm:w-auto order-3 sm:order-1"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>

              <Button
                variant="destructive"
                onClick={handleDiscard}
                className="w-full sm:w-auto order-2"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Discard Changes
              </Button>

              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full sm:w-auto order-1 sm:order-3 bg-[#0074C7] hover:bg-[#0056a3] text-white font-medium"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save First
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
