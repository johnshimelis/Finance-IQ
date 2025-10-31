"use client";

import React from "react";
import { createPortal } from "react-dom";

type DrawerEntry = {
  id: string;
  node: React.ReactNode;
};

type DrawerPortalContextType = {
  openDrawer: (id: string, node: React.ReactNode) => void;
  closeDrawer: (id: string) => void;
  closeAll: () => void;
};

const DrawerPortalContext = React.createContext<DrawerPortalContextType | null>(
  null
);

export function useDrawerPortal(): DrawerPortalContextType {
  const ctx = React.useContext(DrawerPortalContext);
  if (!ctx) {
    throw new Error("useDrawerPortal must be used within DrawerPortalProvider");
  }
  return ctx;
}

export function DrawerPortalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [drawers, setDrawers] = React.useState<DrawerEntry[]>([]);

  const openDrawer = React.useCallback((id: string, node: React.ReactNode) => {
    setDrawers((prev) => {
      const exists = prev.some((d) => d.id === id);
      if (exists) {
        return prev.map((d) => (d.id === id ? { id, node } : d));
      }
      return [...prev, { id, node }];
    });
  }, []);

  const closeDrawer = React.useCallback((id: string) => {
    setDrawers((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const closeAll = React.useCallback(() => setDrawers([]), []);

  // Close on ESC
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAll]);

  const contextValue = React.useMemo(
    () => ({ openDrawer, closeDrawer, closeAll }),
    [openDrawer, closeDrawer, closeAll]
  );

  return (
    <DrawerPortalContext.Provider value={contextValue}>
      {children}
      {drawers.map((d) =>
        createPortal(
          <React.Fragment key={d.id}>{d.node}</React.Fragment>,
          document.body
        )
      )}
    </DrawerPortalContext.Provider>
  );
}
