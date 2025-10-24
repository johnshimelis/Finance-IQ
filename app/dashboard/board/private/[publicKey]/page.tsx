"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePageName } from "@/app/context/PageContext";
import { LoadingScreen } from "@/components/ui/loading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Eye, Lock, Home, LogIn, UserPlus } from "lucide-react";
import Board from "../../../componenets/board";
import { BoardFinanceProvider } from "../../../componenets/BoardFinanceContext";
import { DashboardFilterProvider } from "../../contexts/DashboardFilterContext";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/utils/supabase/client";
import DashboardMetadataSidebar from "../../components/DashboardMetadataSidebar";

interface BoardData {
  id: string;
  board_name: string;
  description?: string;
  category: string;
  elements: any[];
  period_config: any;
  board_config: any;
  layout_config: any;
  financial_data: any;
  accounts: any;
  user_id: string;
  is_public: boolean;
  public_key: string;
  instance_id?: string;
  is_template?: boolean;
  thumbnail_url?: string;
  tags?: string[];
  created_at?: string;
  updated_at?: string;
  last_accessed_at?: string;
  user_permission?: {
    role: "owner" | "editor" | "viewer";
    can_share: boolean;
    can_edit: boolean;
    can_duplicate: boolean;
  };
  is_shared?: boolean;
  financial_data_metadata?: {
    start_date?: string;
    end_date?: string;
    date_range?: string;
    last_updated?: string;
  };
}

export default function PublicBoardPage() {
  const params = useParams();
  const publicKey = params.publicKey as string;
  const router = useRouter();
  const { setPageName, clearPageName } = usePageName();

  const [boardData, setBoardData] = useState<BoardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [shouldLoadBoard, setShouldLoadBoard] = useState(false);
  const [initialFilter, setInitialFilter] = useState<any>(null);
  const [initialFilters, setInitialFilters] = useState<any>({});
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Handle navigation to ensure proper provider context
  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Store the current URL for post-login redirect
    const currentPath = window.location.pathname;
    localStorage.setItem("redirectAfterLogin", currentPath);
    console.log("Stored redirect path for login:", currentPath);

    // Use Next.js router for navigation
    router.push("/log-in");
  };

  const handleSignUpClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Store the current URL for post-login redirect
    const currentPath = window.location.pathname;
    localStorage.setItem("redirectAfterLogin", currentPath);
    console.log("Stored redirect path for signup:", currentPath);

    // Force a full page navigation to ensure providers are properly initialized
    window.location.href = "/sign-up";
  };

  const handleHomeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Force a full page navigation to ensure providers are properly initialized
    window.location.href = "/";
  };

  // Check if user is authenticated and redirect to internal board URL
  useEffect(() => {
    console.log(
      "🚀 AUTH CHECK useEffect triggered for dashboard private board:",
      publicKey
    );
    console.log("🚀 useEffect dependencies:", { publicKey, router });

    const checkAuthAndRedirect = async () => {
      try {
        console.log(
          "🔍 Checking authentication for dashboard private board:",
          publicKey
        );
        const supabase = createClient();
        console.log("📦 Supabase client created");

        // Wait a bit for Supabase to initialize
        await new Promise((resolve) => setTimeout(resolve, 100));

        console.log("🔍 About to call supabase.auth.getUser()");
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        console.log("🔍 Auth result:", { user, authError });

        console.log(
          "👤 User authentication status:",
          user ? "Logged in" : "Not logged in"
        );
        console.log("👤 User data:", user);

        if (user) {
          // User is logged in, fetch board ID and redirect to internal URL
          try {
            console.log("🔍 Fetching board ID for redirect...");
            const response = await fetch(
              `/api/boards/lookup?publicKey=${publicKey}&isPublic=false`
            );
            const result = await response.json();

            console.log("📡 Board lookup response:", result);

            if (result.success && result.data) {
              const redirectUrl = result.data.useDemoInstance
                ? `/dashboard/board/${result.data.boardId}?demo=true`
                : `/dashboard/board/${result.data.boardId}`;
              console.log("✅ Board found, redirecting to:", redirectUrl);
              // Redirect to internal board URL
              window.location.href = redirectUrl;
              return;
            } else {
              console.log("❌ Board lookup failed:", result.error);
            }
          } catch (error) {
            console.error("❌ Error fetching board ID for redirect:", error);
          }
        }

        // If not authenticated or lookup failed, allow board loading
        console.log("📄 Continuing with private view");
        setIsCheckingAuth(false);
        setShouldLoadBoard(true);
      } catch (error) {
        console.error("❌ Error checking authentication:", error);
        console.error(
          "❌ Error details:",
          error instanceof Error ? error.message : String(error),
          error instanceof Error ? error.stack : undefined
        );
        setIsCheckingAuth(false);
        setShouldLoadBoard(true);
      }
    };

    checkAuthAndRedirect();
  }, [publicKey, router]);

  useEffect(() => {
    console.log(
      "📋 BOARD LOADING useEffect triggered. shouldLoadBoard:",
      shouldLoadBoard
    );
    if (!shouldLoadBoard) {
      console.log("⏸️ Board loading skipped - waiting for auth check");
      return;
    }
    console.log("✅ Board loading starting...");

    async function loadPublicBoard() {
      try {
        setIsLoading(true);
        setError(null);

        // Get the current origin dynamically
        const currentOrigin = window.location.origin;
        console.log("🌐 Current origin:", currentOrigin);

        const apiUrl = `/api/saved-boards/private/${publicKey}?baseUrl=${encodeURIComponent(
          currentOrigin
        )}`;
        console.log("🔗 Calling API:", apiUrl);
        console.log("🔑 Public Key from params:", publicKey);

        const response = await fetch(apiUrl);
        console.log("📡 Response status:", response.status);
        console.log(
          "📡 Response headers:",
          Object.fromEntries(response.headers.entries())
        );

        const result = await response.json();
        console.log("📄 Response data:", result);

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error(
              "Authentication required to access this private board"
            );
          } else if (response.status === 403) {
            throw new Error("You don't have permission to access this board");
          } else if (response.status === 404) {
            throw new Error("Board not found or access denied");
          }
          throw new Error(result.error || "Failed to load board");
        }

        if (!result.success) {
          throw new Error(result.error || "Board not found or access denied");
        }

        console.log("=== PUBLIC BOARD DATA RECEIVED ===");
        console.log("Board data:", result.data.board);
        console.log(
          "Financial data keys:",
          Object.keys(result.data.board.financial_data || {})
        );
        console.log("Accounts data:", result.data.board.accounts);
        console.log("=== END PUBLIC BOARD DATA ===");

        const board = result.data.board;
        setBoardData(board);

        // Set initial filters - prioritize new filters format, fallback to legacy
        if (board.filters && Object.keys(board.filters).length > 0) {
          // New multiple filters format
          setInitialFilters(board.filters);
          setInitialFilter(null); // Clear legacy filter
        } else if (board.board_config?.selectedValues) {
          // Legacy format - convert to new format
          const legacyFilter = {
            type: board.category,
            selectedValues: board.board_config.selectedValues,
          };
          const convertedFilters = {
            [`${board.category}-filter`]: {
              id: `${board.category}-filter`,
              type: board.category,
              selectedValues: board.board_config.selectedValues,
            },
          };
          setInitialFilters(convertedFilters);
          setInitialFilter(legacyFilter); // Keep for backward compatibility
        } else if (board.board_config?.selectedValue) {
          // Legacy single value format - convert to new format
          const legacyFilter = {
            type: board.category,
            selectedValues: [
              {
                id: board.board_config.selectedValue,
                name: board.board_config.selectedValueName || "Unknown",
              },
            ],
          };
          const convertedFilters = {
            [`${board.category}-filter`]: {
              id: `${board.category}-filter`,
              type: board.category,
              selectedValues: [
                {
                  id: board.board_config.selectedValue,
                  name: board.board_config.selectedValueName || "Unknown",
                },
              ],
            },
          };
          setInitialFilters(convertedFilters);
          setInitialFilter(legacyFilter); // Keep for backward compatibility
        } else {
          // No filters
          setInitialFilters({});
          setInitialFilter(null);
        }
      } catch (error) {
        console.error("Error loading public board:", error);
        setError(
          error instanceof Error ? error.message : "Failed to load board"
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadPublicBoard();
  }, [publicKey]);

  // Set page name when board data is loaded
  useEffect(() => {
    if (boardData?.board_name) {
      setPageName(`Private Dashboard Management - ${boardData.board_name}`);
    }
  }, [boardData, setPageName]);

  // Clear page name on unmount
  useEffect(() => {
    return () => {
      clearPageName();
    };
  }, [clearPageName]);

  if (isLoading || isCheckingAuth) {
    console.log("⏳ Showing loading screen");
    return <LoadingScreen />;
  }

  if (error) {
    const isAuthError =
      error.includes("Authentication required") || error.includes("permission");

    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-foreground mb-2">
            {isAuthError ? "Access Required" : "Board Not Found"}
          </h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          {isAuthError ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-4">
                Please sign in to access this private board.
              </p>
              <div className="flex space-x-2 justify-center">
                <Button onClick={handleLoginClick} variant="outline">
                  <LogIn className="h-4 w-4 mr-2" />
                  Login
                </Button>
                <Button onClick={handleSignUpClick}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Sign Up
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              This link may be invalid or the board is no longer accessible.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!boardData) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <AlertDescription>No board data available</AlertDescription>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <style jsx global>{`
        :root {
          --navbar-height: 80px; /* Dashboard private nav bar height */
        }
      `}</style>
      {/* Public Navigation Bar - Matching existing navbar theme */}
      <nav className="w-full bg-[#081D40] py-4 px-4">
        <div className="container mx-auto flex items-center">
          <button onClick={handleHomeClick} className="mr-auto">
            <div className="flex items-center">
              <div className="text-2xl font-bold text-white">
                Finance<span className="text-[#FFC615]">IQ</span>
              </div>
            </div>
          </button>

          <div className="flex items-center space-x-2 md:space-x-4 ml-12 md:ml-24">
            <ThemeToggle />
            <button
              onClick={handleLoginClick}
              className="px-4 py-2 border-2 border-white/30 rounded-lg text-white hover:border-[#3788d8] hover:text-[#3788d8] transition-all duration-300"
            >
              Login
            </button>
            <button
              onClick={handleSignUpClick}
              className="bg-[#FFC615] hover:bg-[#FFC615]/90 text-[#081D40] border-none font-semibold px-4 py-2 rounded-lg"
            >
              <span className="hidden sm:inline">Start Free Trial</span>
              <span className="sm:hidden">Start Trial</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Board Header */}
      <div className="max-w-full px-4 py-6">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {boardData.board_name}
              </h1>
              {boardData.description && (
                <p className="text-muted-foreground">{boardData.description}</p>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center text-sm text-muted-foreground">
                <Lock className="h-4 w-4 mr-2" />
                <span>Private View</span>
              </div>
            </div>
          </div>
        </div>

        {/* Private Board Content */}
        <div className="bg-card rounded-lg shadow-sm border border-border">
          <DashboardFilterProvider
            initialFilter={initialFilter}
            initialFilters={initialFilters}
          >
            <div className="relative h-full">
              {/* Board Content - Full Width */}
              <div className="w-full h-full">
                <BoardFinanceProvider
                  isPublicView={true}
                  publicBoardData={boardData}
                  boardOwnerId={boardData.user_id}
                  boardInstanceId={boardData.instance_id}
                >
                  <Board
                    isPublicView={true}
                    publicBoardData={boardData}
                    elements={boardData.elements}
                    periodConfig={boardData.period_config}
                    layoutConfig={boardData.layout_config}
                  />
                </BoardFinanceProvider>
              </div>

              {/* Dashboard Metadata Sidebar - Overlay */}
              <DashboardMetadataSidebar
                dashboard={boardData}
                currentUser={null}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={() =>
                  setIsSidebarCollapsed(!isSidebarCollapsed)
                }
              />
            </div>
          </DashboardFilterProvider>
        </div>
      </div>
    </div>
  );
}
