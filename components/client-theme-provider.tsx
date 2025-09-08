"use client";

import { usePathname } from "next/navigation";
import { ThemeProvider } from "@/components/theme-provider";

export function ClientThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Force light theme for homepage and /post-onboarding, use system theme for all other pages
  const isLightTheme =
    pathname === "/" ||
    pathname === "/post-onboarding" ||
    pathname === "/log-in" ||
    pathname === "/sign-up" ||
    pathname === "/forgot-password";
  const theme = isLightTheme ? "light" : "system";

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme={theme}
      enableSystem={!isLightTheme}
      forcedTheme={isLightTheme ? "light" : undefined}
    >
      {children}
    </ThemeProvider>
  );
}
