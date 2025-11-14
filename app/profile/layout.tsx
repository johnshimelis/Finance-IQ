"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/top-bar";
import NavigationDrawer from "@/components/navigation-drawer";
import NetSuiteExpirationBar from "@/components/netsuite-expiration-bar";
import { Menu } from "lucide-react";

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screen size
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      <NetSuiteExpirationBar />
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <NavigationDrawer
          isMobileOpen={isMobileDrawerOpen}
          onMobileClose={() => setIsMobileDrawerOpen(false)}
        />
        <main className="flex-1 overflow-auto relative bg-gradient-to-br from-gray-50 to-white">
          {/* Floating menu button for mobile */}
          {isMobile && (
            <button
              onClick={() => setIsMobileDrawerOpen(true)}
              className="fixed left-4 z-30 p-3 bg-white dark:bg-gray-800 rounded-full shadow-lg border border-border hover:bg-muted transition-colors"
              style={{ top: "calc(var(--navbar-height, 56px) + 1rem)" }}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5 text-muted-foreground" />
            </button>
          )}
          {children}
        </main>
      </div>
      <style jsx global>{`
        :root {
          --navbar-height: 56px; /* h-14 = 3.5rem = 56px */
        }
      `}</style>
    </div>
  );
} 