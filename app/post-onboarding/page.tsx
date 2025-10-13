"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { createClient } from "@/utils/supabase/client";
import {
  Loader2,
  PlusCircle,
  Eye,
  Trash2,
  LayoutDashboard,
} from "lucide-react";
import { toast } from "sonner";
import NavbarPostOnboarding from "./NavbarPostOnboarding";
import Image from "next/image";
import { BarChart3, FileText, TrendingUp } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { LoadingScreen } from "@/components/ui/loading";
import { useNetSuiteInstance } from "../context/NetSuiteInstanceContext";

// Helper for relative time
function getRelativeTime(dateString: string) {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffMonths = Math.floor(diffDays / 30);
  if (diffDays < 1) {
    return diffHours <= 1
      ? "just now."
      : `${diffHours} hour${diffHours === 1 ? "" : "s"} ago.`;
  } else if (diffDays < 30) {
    return `${diffDays} day${diffDays === 1 ? "" : "s"} ago.`;
  } else {
    return `${diffMonths} month${diffMonths === 1 ? "" : "s"} ago.`;
  }
}

export default function PostOnboardingPage() {
  // const [instances, setInstances] = useState<NetSuiteInstance[]>([]);
  // const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  // const [error, setError] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [instanceToDelete, setInstanceToDelete] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();
  const {
    instances,
    selectedInstance,
    loading,
    error,
    selectInstance,
    refreshInstances,
    fetchInstances,
  } = useNetSuiteInstance();

  // Authentication check
  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        // Fetch profile status from API
        const response = await fetch("/api/user-profile/status");

        // If not authenticated, redirect to login
        if (response.status === 401) {
          router.push("/log-in");
          return;
        }

        const data = await response.json();

        // If not authenticated, redirect to login
        if (!data.authenticated) {
          router.push("/log-in");
          return;
        }

        // If setup is required, redirect to onboarding
        if (data.setupRequired) {
          router.push("/onboarding?setup=required");
          return;
        }

        // If profile is not complete, redirect to onboarding
        if (!data.profileCompleted) {
          router.push("/onboarding");
          return;
        }

        // User is authenticated and profile is complete, proceed to fetch instances
        setIsAuthChecking(false);
      } catch (err) {
        console.error("Error checking authentication:", err);
        setIsAuthChecking(false);
      }
    };

    checkAuthentication();
  }, [router]);

  useEffect(() => {
    if (isAuthChecking) return; // Don't fetch instances until auth check is complete
    fetchInstances();
  }, [isAuthChecking]);

  const handleSelectInstance = (instance: any, url: string) => {
    // Store selected instance in localStorage or context if needed
    selectInstance(instance);

    // Check if there's a stored redirect path from before login
    const storedRedirect = localStorage.getItem("redirectAfterLogin");

    if (storedRedirect) {
      console.log(
        "Post-onboarding: Found stored redirect path from shared board login"
      );
      console.log("Original stored path:", storedRedirect);

      // Clear the stored redirect path since we're handling it now
      localStorage.removeItem("redirectAfterLogin");

      // When coming from a shared board login, redirect to dashboard instead of the stored path
      // This ensures users land on the main dashboard after instance selection
      console.log("Redirecting to dashboard after shared board login");
      router.push("/dashboard");
    } else {
      // No stored redirect, go to the selected URL as usual
      router.push(url);
    }
  };

  const handleCreateInstance = async () => {
    setCreating(true);
    // Redirect to NetSuite authorization with return URL
    const params = new URLSearchParams({
      returnTo: "/dashboard/settings",
    });
    window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
  };

  const handleViewDemo = () => {
    // Create demo instance object
    const demoInstance = {
      id: "demo-instance",
      netsuite_company: "Demo Company",
      netsuite_role: "Demo Role",
      netsuite_entity: "demo",
      netsuite_company_id: "demo",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Select the demo instance
    selectInstance(demoInstance);

    // Check if there's a stored redirect path from before login
    const storedRedirect = localStorage.getItem("redirectAfterLogin");

    if (storedRedirect) {
      console.log(
        "Post-onboarding (Demo): Found stored redirect path from shared board login"
      );
      console.log("Original stored path:", storedRedirect);

      // Clear the stored redirect path since we're handling it now
      localStorage.removeItem("redirectAfterLogin");

      // When coming from a shared board login, redirect to dashboard instead of the stored path
      console.log("Redirecting to dashboard after shared board login (Demo)");
      router.push("/dashboard");
    } else {
      // No stored redirect, go to dashboard as usual
      router.push("/dashboard");
    }
  };

  const handleDeleteInstance = (instance: any) => {
    setInstanceToDelete(instance);
    setDeleteModalOpen(true);
  };

  const confirmDeleteInstance = async () => {
    if (!instanceToDelete) return;

    setDeleting(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast.error("Authentication required");
        return;
      }

      const { error } = await supabase
        .from("user_netsuite_tokens")
        .delete()
        .eq("id", instanceToDelete.id);

      if (!error) {
        toast.success(
          `NetSuite instance "${instanceToDelete.netsuite_company}" deleted successfully`
        );
        // Refresh the instances list
        await fetchInstances();
        setDeleteModalOpen(false);
        setInstanceToDelete(null);
      } else {
        toast.error("Failed to delete NetSuite instance");
      }
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete NetSuite instance");
    } finally {
      setDeleting(false);
    }
  };

  // Show loading screen while checking authentication
  if (isAuthChecking) {
    return <LoadingScreen />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-[#0074C7] hover:bg-[#081D40] text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted flex flex-col">
      <NavbarPostOnboarding />
      <div className="flex-1 flex flex-col items-center justify-start gap-8 px-4 py-8 w-full max-w-7xl mx-auto">
        {/* CTA Card - Top and Centered */}
        <div className="w-full max-w-xl mb-8 flex-shrink-0 flex flex-col justify-center">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-foreground text-center">
                Welcome to FinanceIQ!
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-6 text-center text-muted-foreground">
                Integrate your NetSuite account(s) to unlock powerful financial
                insights, real-time analytics, and seamless management. <br />
                <span className="font-semibold text-[#0074C7]">
                  Now you can connect and manage multiple NetSuite accounts!
                </span>
              </div>
              <div className="flex flex-col md:flex-row gap-4 mb-2 justify-center">
                <Button
                  onClick={handleCreateInstance}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#0074C7] hover:bg-[#081D40] text-white text-lg py-3"
                  disabled={creating}
                >
                  {creating ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <PlusCircle className="h-5 w-5" />
                  )}
                  {creating ? "Redirecting..." : "Create NetSuite Instance"}
                </Button>
                <Button
                  onClick={handleViewDemo}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#FFC615] hover:bg-[#E6B000] text-white text-lg py-3"
                >
                  <Eye className="h-5 w-5" />
                  View Demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        {/* NetSuite Instances Table */}
        <div className="w-full max-w-2xl mt-2">
          <div className="text-foreground font-semibold mb-2 text-lg">
            Your NetSuite Instances
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : instances.length === 0 ? (
            <div className="text-muted-foreground text-sm">
              No NetSuite instances found. Create one to get started.
            </div>
          ) : (
            <div className="rounded-lg shadow border border-border bg-white overflow-x-auto md:overflow-x-visible">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Created At
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Updated At
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Visit
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {instances.map((instance) => (
                    <tr key={instance.id} className="hover:bg-muted transition">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {instance.netsuite_company || "NetSuite Instance"}
                      </td>
                      <td className="px-4 py-3 text-foreground">
                        {instance.netsuite_role}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {getRelativeTime(instance.created_at)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {getRelativeTime(instance.updated_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-6 justify-center">
                          <div className="flex flex-col items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="hover:bg-secondary rounded-full p-2 transition"
                                    aria-label="Go to Analysis"
                                    onClick={() =>
                                      handleSelectInstance(
                                        instance,
                                        `/dashboard/board`
                                      )
                                    }
                                  >
                                    <LayoutDashboard className="h-5 w-5 text-[#0074C7]" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Dashboard</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <span className="text-xs text-foreground mt-1">
                              Dashboard
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="hover:bg-secondary rounded-full p-2 transition"
                                    aria-label="Go to Analysis"
                                    onClick={() =>
                                      handleSelectInstance(
                                        instance,
                                        `/dashboard`
                                      )
                                    }
                                  >
                                    <BarChart3 className="h-5 w-5 text-[#0074C7]" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Analysis</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <span className="text-xs text-foreground mt-1">
                              Analysis
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="hover:bg-secondary rounded-full p-2 transition"
                                    aria-label="Go to Report"
                                    onClick={() =>
                                      handleSelectInstance(
                                        instance,
                                        `/dashboard/finance-report`
                                      )
                                    }
                                  >
                                    <FileText className="h-5 w-5 text-[#FFC615]" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Report</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <span className="text-xs text-foreground mt-1">
                              Report
                            </span>
                          </div>
                          <div className="flex flex-col items-center">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    className="hover:bg-secondary rounded-full p-2 transition"
                                    aria-label="Go to Forecast"
                                    onClick={() =>
                                      handleSelectInstance(
                                        instance,
                                        `/dashboard/forecast`
                                      )
                                    }
                                  >
                                    <TrendingUp className="h-5 w-5 text-[#3788d8]" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Forecast</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <span className="text-xs text-foreground mt-1">
                              Forecast
                            </span>
                          </div>
                          {instance.id != "demo-instance" && (
                            <div className="flex flex-col items-center">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      className="hover:bg-red-100 rounded-full p-2 transition"
                                      aria-label="Delete Instance"
                                      onClick={() =>
                                        handleDeleteInstance(instance)
                                      }
                                    >
                                      <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    Delete Instance
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <span className="text-xs text-foreground mt-1">
                                Delete
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {/* Footer - Benefits of NetSuite Integration & Multi-Account */}
      <footer className="relative overflow-hidden mt-8 py-12">
        {/* Background */}
        <div className="absolute inset-0 bg-[#101d41]"></div>
        <div className="relative z-10 container mx-auto px-6">
          <div className="flex flex-col lg:flex-row items-center justify-between">
            {/* Left Content */}
            <div className="lg:w-1/2 text-white mb-8 lg:mb-0">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-medium text-white/80 mb-4">
                <div className="w-1.5 h-1.5 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                NETSUITE INTEGRATION
              </div>
              {/* Main Heading */}
              <h2 className="text-2xl lg:text-3xl font-bold leading-tight mb-4">
                Unlock the Power of{" "}
                <span className="text-yellow-400">NetSuite</span> in FinanceIQ
              </h2>
              {/* Description */}
              <p className="text-sm lg:text-base text-white/80 mb-6 leading-relaxed">
                Integrate your NetSuite accounts to access real-time financial
                data, automate reporting, and gain actionable insights. <br />
                <span className="font-semibold text-white">
                  Now supporting multiple NetSuite accounts per user for even
                  greater flexibility!
                </span>
              </p>
              {/* Feature List */}
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                    <svg
                      className="w-2 h-2 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <span className="text-white/90 font-medium text-sm">
                    Connect multiple NetSuite accounts
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                    <svg
                      className="w-2 h-2 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <span className="text-white/90 font-medium text-sm">
                    Automate financial reporting
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-blue-50 dark:bg-blue-900/200 flex items-center justify-center">
                    <svg
                      className="w-2 h-2 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <span className="text-white/90 font-medium text-sm">
                    Real-time analytics & insights
                  </span>
                </div>
              </div>
            </div>
            {/* Right Content - (dashboard mockups for post-onboarding) */}
            <div className="lg:w-1/2 relative">
              <div className="relative max-w-lg mx-auto">
                {/* Main Dashboard Card - Your Dashboard */}
                <div className="bg-card rounded-lg shadow-xl p-4 transform rotate-2 hover:rotate-0 transition-transform duration-300">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                    <span className="font-semibold text-foreground text-sm">
                      Your Dashboard
                    </span>
                  </div>
                  <div className="relative w-full h-24 overflow-hidden rounded">
                    <Image
                      src="/profitability.png"
                      alt="Dashboard Analytics"
                      fill
                      className="object-cover object-center"
                      sizes="300px"
                    />
                  </div>
                </div>
                {/* Secondary Cards */}
                <div className="absolute -top-2 -right-2 bg-white rounded shadow-lg p-3 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                  <div className="flex items-center gap-1 mb-1">
                    <div className="w-1.5 h-1.5 bg-blue-50 dark:bg-blue-900/200 rounded-full"></div>
                    <span className="text-xs font-semibold text-foreground">
                      Recent Reports
                    </span>
                  </div>
                  <div className="relative h-12 w-16 overflow-hidden rounded">
                    <Image
                      src="/expenses.png"
                      alt="Reports Chart"
                      fill
                      className="object-cover object-center"
                      sizes="64px"
                    />
                  </div>
                </div>
                <div className="absolute -bottom-4 -left-2 bg-white rounded shadow-lg p-3 transform rotate-3 hover:rotate-0 transition-transform duration-300">
                  <div className="flex items-center gap-1 mb-1">
                    <div className="w-1.5 h-1.5 bg-orange-500 rounded-full"></div>
                    <span className="text-xs font-semibold text-foreground">
                      Insights
                    </span>
                  </div>
                  <div className="relative h-12 w-16 overflow-hidden rounded">
                    <Image
                      src="/revenue.png"
                      alt="Revenue Insights"
                      fill
                      className="object-cover object-center"
                      sizes="64px"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Are you sure?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this NetSuite instance (
              {instanceToDelete?.netsuite_company})? This action cannot be
              undone and will remove all associated data for this instance.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteModalOpen(false);
                setInstanceToDelete(null);
              }}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteInstance}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
