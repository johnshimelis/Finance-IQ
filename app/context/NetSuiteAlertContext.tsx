"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface NetSuiteAlertContextType {
  isAlertVisible: boolean;
  setIsAlertVisible: (visible: boolean) => void;
}

const NetSuiteAlertContext = createContext<
  NetSuiteAlertContextType | undefined
>(undefined);

export function NetSuiteAlertProvider({ children }: { children: ReactNode }) {
  const [isAlertVisible, setIsAlertVisible] = useState(false);

  return (
    <NetSuiteAlertContext.Provider
      value={{ isAlertVisible, setIsAlertVisible }}
    >
      {children}
    </NetSuiteAlertContext.Provider>
  );
}

export function useNetSuiteAlert() {
  const context = useContext(NetSuiteAlertContext);
  if (context === undefined) {
    // Return default values when context is not available
    return {
      isAlertVisible: false,
      setIsAlertVisible: () => {},
    };
  }
  return context;
}
