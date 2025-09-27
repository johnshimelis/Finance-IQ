import { createContext, useContext, useState } from "react";

interface BoardManagementContextType {
  currentView: "dashboard" | "editor";
  setCurrentView: (view: "dashboard" | "editor") => void;
}

const BoardManagementContext = createContext<BoardManagementContextType | undefined>(
  undefined
);

export function BoardManagementProvider({ children }: { children: React.ReactNode }) {
  const [currentView, setCurrentView] = useState<"dashboard" | "editor">("dashboard");

  return (
    <BoardManagementContext.Provider value={{ currentView, setCurrentView }}>
      {children}
    </BoardManagementContext.Provider>
  );
}

export function useBoardManagement() {
  const context = useContext(BoardManagementContext);
  if (context === undefined) {
    throw new Error(
      "useBoardManagement must be used within a BoardManagementProvider"
    );
  }
  return context;
}
