import { useEffect, useState } from "react";

interface ViewportInfo {
  height: number;
  isMobile: boolean;
  isKeyboardOpen: boolean;
  safeAreaInsets: {
    top: number;
    bottom: number;
  };
}

export function useMobileViewport(): ViewportInfo {
  const [viewportInfo, setViewportInfo] = useState<ViewportInfo>({
    height: typeof window !== "undefined" ? window.innerHeight : 0,
    isMobile: false,
    isKeyboardOpen: false,
    safeAreaInsets: { top: 0, bottom: 0 },
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateViewportInfo = () => {
      const height = window.innerHeight;
      const isMobile = window.innerWidth < 768;

      // Detect if virtual keyboard is open (mobile only)
      const isKeyboardOpen = isMobile && height < window.screen.height * 0.75;

      // Get safe area insets (modern mobile browsers)
      const safeAreaInsets = {
        top: parseInt(
          getComputedStyle(document.documentElement).getPropertyValue(
            "env(safe-area-inset-top)"
          ) || "0"
        ),
        bottom: parseInt(
          getComputedStyle(document.documentElement).getPropertyValue(
            "env(safe-area-inset-bottom)"
          ) || "0"
        ),
      };

      setViewportInfo({
        height,
        isMobile,
        isKeyboardOpen,
        safeAreaInsets,
      });
    };

    // Initial update
    updateViewportInfo();

    // Listen for resize events
    window.addEventListener("resize", updateViewportInfo);
    window.addEventListener("orientationchange", updateViewportInfo);

    // Listen for visual viewport changes (better keyboard detection)
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", updateViewportInfo);
    }

    return () => {
      window.removeEventListener("resize", updateViewportInfo);
      window.removeEventListener("orientationchange", updateViewportInfo);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", updateViewportInfo);
      }
    };
  }, []);

  return viewportInfo;
}
