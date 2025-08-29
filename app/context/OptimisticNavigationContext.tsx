"use client";

import { usePathname } from "next/navigation";
import { createContext, ReactNode, useContext, useOptimistic, startTransition } from "react";

type OptimisticNavigationContextType = {
  isNavigating: boolean;
  optimisticPathname: string;
  setOptimisticPathname: (path: string) => void;
};

type OptimisticNavigationContextProviderProps = {
  children: ReactNode;
};

const OptimisticNavigationContext = createContext<
  OptimisticNavigationContextType | undefined
>(undefined);

/**
 * This context provider provides optimistic navigation state for instant visual feedback.
 * Uses React 18's useOptimistic hook for immediate UI updates.
 */
export const OptimisticNavigationContextProvider = ({
  children,
}: OptimisticNavigationContextProviderProps) => {
  const pathname = usePathname();
  const [optimisticPathname, setOptimisticPathnameInternal] = useOptimistic(
    pathname,
    (_, action: string) => action
  );

  // Wrap optimistic state updates in startTransition to avoid the error
  const setOptimisticPathname = (path: string) => {
    startTransition(() => {
      setOptimisticPathnameInternal(path);
    });
  };

  return (
    <OptimisticNavigationContext.Provider
      value={{
        isNavigating: pathname !== optimisticPathname,
        optimisticPathname,
        setOptimisticPathname,
      }}
    >
      {children}
    </OptimisticNavigationContext.Provider>
  );
};

/**
 * Hook to access optimistic navigation state and controls.
 */
export const useOptimisticNavigation = () => {
  const context = useContext(OptimisticNavigationContext);
  if (!context) {
    throw new Error(
      "useOptimisticNavigation must be used within a OptimisticNavigationContextProvider"
    );
  }
  return context;
};