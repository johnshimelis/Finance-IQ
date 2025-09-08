"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

export function GlobalNavigationHandler() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const handleNavigateToTab = (event: CustomEvent) => {
      const targetPath = event.detail.path;

      // If we're not on the board page, navigate directly
      if (!pathname.includes("/board")) {
        router.push(targetPath);
        return;
      }

      // If we're on the board page, let the board page handle the navigation guard
      // The board page will listen for this event and handle unsaved changes
    };

    window.addEventListener(
      "navigate-to-tab",
      handleNavigateToTab as EventListener
    );
    return () => {
      window.removeEventListener(
        "navigate-to-tab",
        handleNavigateToTab as EventListener
      );
    };
  }, [router, pathname]);

  return null; // This component doesn't render anything
}
