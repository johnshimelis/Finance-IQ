"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface UseUnsavedChangesGuardProps {
  hasUnsavedChanges: boolean;
  onSave?: () => Promise<void>;
  onDiscard?: () => void;
}

export function useUnsavedChangesGuard({
  hasUnsavedChanges,
  onSave,
  onDiscard,
}: UseUnsavedChangesGuardProps) {
  const router = useRouter();
  const pendingNavigation = useRef<string | null>(null);
  const isNavigating = useRef(false);

  // Handle browser navigation (back/forward/close/refresh)
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChanges && !isNavigating.current) {
        event.preventDefault();
        event.returnValue =
          "You have unsaved changes. Are you sure you want to leave?";
        return "You have unsaved changes. Are you sure you want to leave?";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Navigate with unsaved changes check
  const navigateWithGuard = useCallback(
    (path: string) => {
      if (!hasUnsavedChanges) {
        // No unsaved changes, navigate immediately
        isNavigating.current = true;
        router.push(path);
        return;
      }

      // Store the pending navigation
      pendingNavigation.current = path;

      // Dispatch custom event to show confirmation dialog
      const event = new CustomEvent("show-unsaved-changes-dialog", {
        detail: { pendingPath: path },
      });
      window.dispatchEvent(event);
    },
    [hasUnsavedChanges, router]
  );

  // Handle save and continue
  const handleSaveAndContinue = useCallback(async () => {
    if (onSave) {
      try {
        await onSave();
        // After successful save, navigate to pending path
        if (pendingNavigation.current) {
          isNavigating.current = true;
          router.push(pendingNavigation.current);
          pendingNavigation.current = null;
        }
      } catch (error) {
        console.error("Failed to save changes:", error);
        // Don't navigate if save failed
      }
    }
  }, [onSave, router]);

  // Handle discard and continue
  const handleDiscardAndContinue = useCallback(() => {
    if (onDiscard) {
      onDiscard();
    }

    // Navigate to pending path
    if (pendingNavigation.current) {
      isNavigating.current = true;
      router.push(pendingNavigation.current);
      pendingNavigation.current = null;
    }
  }, [onDiscard, router]);

  // Handle cancel navigation
  const handleCancelNavigation = useCallback(() => {
    pendingNavigation.current = null;
  }, []);

  return {
    navigateWithGuard,
    handleSaveAndContinue,
    handleDiscardAndContinue,
    handleCancelNavigation,
    pendingNavigation: pendingNavigation.current,
  };
}
