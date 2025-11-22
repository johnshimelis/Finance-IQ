"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Download,
  Loader2,
  Save,
  Share2,
  Copy,
  Check,
  X,
  Mail,
  Users,
  Lock,
  Globe,
  AlertCircle,
  Eye,
  Edit,
  Crown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { flushSync } from "react-dom";
import { report } from "process";
import DownloadingIndicator from "./DownloadingIndicator";
import ReportFilterDropdown from "./ReportFilterDropdown";
import { useFinanceData } from "../contexts/FinanceDataContext";
import { usePathname } from "next/navigation";

interface ReportHeaderProps {
  onDownload: () => void;
  isGenerating: boolean;
  onSave?: () => void;
  isSaving?: boolean;
  showSaveButton?: boolean;
  title?: string;
  onShare?: () => void;
  // New permission flags
  canSave?: boolean;
  canShare?: boolean;
  canDownload?: boolean;
  // Public access props
  isPublic?: boolean;
  publicKey?: string;
  userId?: string;
  reportId?: string;
  // Callback to refresh parent data when public status changes
  onRefreshData?: () => void;
  // Unsaved changes indicator
  hasUnsavedChanges?: boolean;
}

interface InvitedUser {
  email: string;
  permission: "viewer" | "editor" | "owner";
  status: "pending" | "accepted" | "declined";
}

export default function ReportHeader({
  onDownload,
  isGenerating,
  onSave,
  isSaving = false,
  showSaveButton = false,
  title = "Financial Report",
  onShare,
  canSave = true,
  canShare = true,
  canDownload = true,
  isPublic = false,
  publicKey,
  reportId,
  onRefreshData,
  hasUnsavedChanges = false,
}: ReportHeaderProps) {
  const pathname = usePathname();
  const isNewReportPage = pathname?.startsWith("/finance-report/new-report");
  // Get filter data from context (only need isFilterActive for potential future use)
  const { isFilterActive } = useFinanceData();

  const [showSharePopup, setShowSharePopup] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareMode, setShareMode] = useState<"restricted" | "public">(
    "restricted"
  );
  const [invitedUsers, setInvitedUsers] = useState<InvitedUser[]>([
    { email: "", permission: "viewer", status: "pending" },
  ]);
  const [isSendingInvites, setIsSendingInvites] = useState(false);
  const [reportMadePublic, setReportMadePublic] = useState(false);
  const [localPublicKey, setLocalPublicKey] = useState<string | undefined>(
    undefined
  );

  // Use a ref to store the new public key immediately when API responds
  const newPublicKeyRef = useRef<string | undefined>(undefined);

  // Flag to track if save was triggered by share button
  const [saveTriggeredByShare, setSaveTriggeredByShare] = useState(false);

  const effectivePublicKey =
    newPublicKeyRef.current ?? localPublicKey ?? publicKey;

  console.log("reportId:", reportId);
  const newReportId = reportId;

  console.log("canSave:", canSave);
  console.log("canShare:", canShare);
  console.log("canDownload:", canDownload);
  // canShare=true;
  // canDownload=true;
  // canSave=true;

  // Public link generation
  const generatePublicLink = () => {
    const keyToUse = effectivePublicKey; // single source of truth
    console.log(
      "[ReportHeader] generatePublicLink -> effectivePublicKey:",
      keyToUse
    );

    if (keyToUse) {
      const publicUrl = `${window.location.origin}/finance-report/public/${keyToUse}`;
      navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      console.log("[ReportHeader] Public link copied:", publicUrl);
    } else {
      console.error(
        "[ReportHeader] No public key available for link generation"
      );
    }
  };

  // Listen for URL changes after auto-save
  useEffect(() => {
    const handleUrlChange = () => {
      // If share popup is open and URL changed from template to actual report ID
      if (showSharePopup) {
        const currentUrl = window.location.href;
        const isTemplateUrl = currentUrl.includes("/new?templateId=");

        if (!isTemplateUrl) {
          console.log(
            "[Share] URL updated to actual report, refreshing share popup"
          );
          // Force re-render of share popup to get new URL
          setShowSharePopup(false);
          setTimeout(() => setShowSharePopup(true), 100);
        }
      }
    };

    // Listen for popstate events (URL changes)
    window.addEventListener("popstate", handleUrlChange);

    // Also check for URL changes via history.replaceState
    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      setTimeout(handleUrlChange, 100);
    };

    return () => {
      window.removeEventListener("popstate", handleUrlChange);
      window.history.replaceState = originalReplaceState;
    };
  }, [showSharePopup]);

  // Listen for save dialog close events
  useEffect(() => {
    const handleSaveDialogClose = (event: CustomEvent) => {
      console.log("[Share] Save dialog closed event received:", event.detail);
      if (event.detail?.success) {
        // Save was successful
        if (saveTriggeredByShare) {
          console.log(
            "[Share] Save successful, automatically opening share popup"
          );
          // Reset the flag
          setSaveTriggeredByShare(false);

          // Wait a bit for the URL to update, then open share popup
          setTimeout(() => {
            console.log("[Share] Opening share popup after successful save");
            setShowSharePopup(true);
          }, 800); // Wait for URL update and redirect to complete
        }
      } else {
        // Save dialog closed without saving (cancelled or error)
        console.log(
          "[Share] Save dialog closed without saving, resetting share flag"
        );
        setSaveTriggeredByShare(false);
      }

      // Always reset the global flag
      (window as any).saveTriggeredByShare = false;
    };

    // Listen for custom save dialog close event
    window.addEventListener(
      "saveDialogClosed",
      handleSaveDialogClose as EventListener
    );

    return () => {
      window.removeEventListener(
        "saveDialogClosed",
        handleSaveDialogClose as EventListener
      );
    };
  }, [saveTriggeredByShare]);

  // Initialize localPublicKey when component mounts if report is already public
  useEffect(() => {
    if (isPublic && publicKey && !localPublicKey) {
      console.log(
        "[ReportHeader] Initializing localPublicKey with existing public key:",
        publicKey
      );
      setLocalPublicKey(publicKey);
      setReportMadePublic(true);
    }
  }, [isPublic, publicKey, localPublicKey]);

  // Monitor localPublicKey changes for debugging
  useEffect(() => {
    console.log("[ReportHeader] localPublicKey changed to:", localPublicKey);
  }, [localPublicKey]);

  // Monitor reportMadePublic changes for debugging
  useEffect(() => {
    console.log(
      "[ReportHeader] reportMadePublic changed to:",
      reportMadePublic
    );
  }, [reportMadePublic]);

  // Email validation function
  const validateEmail = (email: string): string => {
    if (!email.trim()) return "Email is required";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";

    // Check for common invalid patterns
    if (email.includes("..") || email.startsWith(".") || email.endsWith(".")) {
      return "Please enter a valid email address";
    }

    if (email.length > 254) return "Email is too long";

    return ""; // No error
  };

  // Validate all emails
  const validateAllEmails = (): boolean => {
    return invitedUsers.every((user) => !validateEmail(user.email));
  };

  const handleShare = async () => {
    if (!canShare) return;
    if (onShare) {
      onShare();
      return;
    }

    // Check if we're on a template URL (new?templateId=...)
    const isTemplateUrl =
      window.location.pathname.includes("/new") &&
      window.location.search.includes("templateId");

    if (isTemplateUrl) {
      // Report not saved yet - open save dialog first
      console.log("[Share] Report not saved, opening save dialog first...");

      // Set flag that save was triggered by share button
      setSaveTriggeredByShare(true);

      // Set global flag for FinanceReportView to detect
      (window as any).saveTriggeredByShare = true;

      // Open save dialog
      const saveEvent = new CustomEvent("openSaveDialog");
      window.dispatchEvent(saveEvent);

      // Don't open share popup yet - it will open automatically after save
      return;
    }

    // Report is already saved - open share popup directly
    console.log("[Share] Report already saved, opening share popup...");
    setShowSharePopup(true);
  };

  const handleCopyUrl = async () => {
    try {
      // Get the current URL
      let url = typeof window !== "undefined" ? window.location.href : "";

      // Check if we're on a template URL and should wait for save
      const isTemplateUrl =
        window.location.pathname.includes("/new") &&
        window.location.search.includes("templateId");

      if (isTemplateUrl) {
        // Show message that report needs to be saved first
        const notification = document.createElement("div");
        notification.className =
          "fixed top-4 right-4 bg-yellow-50 dark:bg-yellow-900/200 text-white px-6 py-3 rounded-md shadow-lg z-50";
        notification.innerHTML = `
          <div class="flex items-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
            <span>Please save your report first to get a shareable link!</span>
          </div>
        `;
        document.body.appendChild(notification);

        // Remove notification after 5 seconds
        setTimeout(() => {
          if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
          }
        }, 5000);

        return;
      }

      if (!url) throw new Error("No URL available");

      // Try modern clipboard API first
      if (
        typeof navigator !== "undefined" &&
        "clipboard" in navigator &&
        typeof navigator.clipboard?.writeText === "function" &&
        window.isSecureContext
      ) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }

      // Fallback for older browsers / insecure contexts
      try {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "-9999px";
        textArea.style.opacity = "0";
        textArea.style.pointerEvents = "none";

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const successful = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (successful) {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          return;
        }
      } catch (fallbackError) {
        console.warn("Fallback clipboard method failed:", fallbackError);
      }

      // If all methods fail, show manual copy option
      const manualUrl = prompt("Copy this link manually:", url);
      if (manualUrl !== null) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (error) {
      console.error("Error copying to clipboard:", error);
      // Final fallback - show URL in prompt
      const url = typeof window !== "undefined" ? window.location.href : "";
      prompt("Copy this link manually:", url);
    }
  };

  const closeSharePopup = () => {
    setShowSharePopup(false);
    setCopied(false);
    setInvitedUsers([{ email: "", permission: "viewer", status: "pending" }]);
    setShareMode("restricted");

    // Don't reset public state if the report is actually public
    // Only reset if we're closing without making the report public
    if (!reportMadePublic && !isPublic) {
      setReportMadePublic(false);
      setLocalPublicKey(undefined);
    }
  };

  const addUser = () => {
    setInvitedUsers([
      ...invitedUsers,
      { email: "", permission: "viewer", status: "pending" },
    ]);
  };

  const removeUser = (index: number) => {
    if (invitedUsers.length > 1) {
      const newUsers = invitedUsers.filter((_, i) => i !== index);
      setInvitedUsers(newUsers);
    }
  };

  const updateUser = (
    index: number,
    field: keyof InvitedUser,
    value: string
  ) => {
    const newUsers = [...invitedUsers];
    if (field === "email") {
      newUsers[index] = { ...newUsers[index], email: value };
    } else if (field === "permission") {
      const normalized = String(value).trim().toLowerCase() as
        | "viewer"
        | "editor"
        | "owner";
      const mapped: "viewer" | "editor" | "owner" =
        normalized === "owner"
          ? "owner"
          : normalized === "editor"
          ? "editor"
          : "viewer";
      newUsers[index] = { ...newUsers[index], permission: mapped };
    }
    setInvitedUsers(newUsers);
  };

  // Dedicated handler for public flow
  const handleMakePublic = async () => {
    if (!canShare) return;
    const reportId = newReportId;
    if (!reportId && reportId === "new") return alert("Save your report first");

    setIsSendingInvites(true);
    try {
      const res = await fetch("/api/saved-reports/public-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, makePublic: true }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.error || "Failed");

      // const newKey = data?.data?.publicKey ?? data?.data?.public_key;
      const newKey = reportId;
      if (!newKey) throw new Error("API did not return public key");

      flushSync(() => {
        newPublicKeyRef.current = newKey;
        setLocalPublicKey(newKey);
        setReportMadePublic(true);
        setShareMode("public");
        setShowSharePopup(true);
      });

      onRefreshData?.(); // optional
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Error making report public");
    } finally {
      setIsSendingInvites(false);
    }
  };

  function buildPrivateReportUrl(reportId?: string) {
    if (typeof window === "undefined" || !reportId) return "";
    return new URL(
      `/finance-report/private/${reportId}`,
      window.location.origin
    ).toString();
  }

  // inside ReportHeader component
  const handleSendInvites = async () => {
    setIsSendingInvites(true);

    try {
      if (shareMode === "public") {
        return;
      }

      // For restricted mode, handle email invitations
      if (!validateAllEmails()) {
        alert("Please fix all email validation errors before sending invites.");
        return;
      }
      if (invitedUsers.some((user) => user.email.trim() === "")) {
        alert("Please fill in all email addresses or remove empty fields.");
        return;
      }

      const validUsers = invitedUsers
        .filter((u) => u.email.trim() !== "")
        .map((u) => ({ email: u.email.trim(), role: u.permission }));

      console.log("window.location.href", window.location.href);

      const idForUrl = newReportId;
      const privateUrl = buildPrivateReportUrl(idForUrl);
      console.log("privateUrl", privateUrl);

      // Build payload for restricted mode
      const payload = {
        shareMode,
        reportTitle: title,
        reportUrl: privateUrl,
        invitedUsers: validUsers,
      };

      // Send invites for restricted mode
      const res = await fetch("/api/report-invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || "Failed to send invites");
      }

      // Persist sharing metadata via your existing auto-save mechanism
      try {
        const evt = new CustomEvent("autoSaveReport", {
          detail: {
            shareMode,
            invitedUsers: validUsers, // [{ email, role }]
          },
        });
        window.dispatchEvent(evt);
      } catch (dispatchError) {
        console.warn(
          "[Share] Failed to dispatch autoSaveReport:",
          dispatchError
        );
      }

      // Optional: toast UI here instead of alert
      // e.g. toast.success(`Invites sent to ${validUsers.length} people`)
      closeSharePopup();
    } catch (error) {
      console.error("Error handling share:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to process share request. Please try again."
      );
    } finally {
      setIsSendingInvites(false);
    }
  };

  return (
    <>
      <DownloadingIndicator isVisible={isGenerating} />
      <div
        className="flex justify-between items-center w-full"
      >
        {/* Filter Section */}
        <div className={`flex items-center ${isNewReportPage ? "gap-5 pr-4" : "gap-4"}`}>
          <ReportFilterDropdown
            buttonClassName={
              isNewReportPage
                ? "h-11 px-5 min-w-[160px] rounded-full border border-[#D6E4F4] bg-white text-sm font-semibold text-[#081D40] shadow-sm hover:bg-[#F5F8FC]"
                : undefined
            }
            activeButtonClassName={
              isNewReportPage
                ? "border-[#0B69C8] bg-[#E8F1FD]"
                : undefined
            }
          />
        </div>

        {/* Action Buttons */}
        <div
          className={`flex items-center ${
            isNewReportPage ? "gap-4" : "gap-3"
          }`}
        >
          {showSaveButton && onSave && canSave && (
            <Button
              onClick={onSave}
              variant="outline"
              size={isNewReportPage ? "default" : "lg"}
              disabled={isSaving || isGenerating}
              className={
                isNewReportPage
                  ? [
                      "h-11 rounded-full px-5 text-sm font-semibold gap-2 transition-colors",
                      hasUnsavedChanges
                        ? "border-[#F2C27A] bg-[#FFF7EA] text-[#7A4B00] shadow-sm"
                        : "border-[#D6E4F4] bg-white text-[#081D40] shadow-sm hover:bg-[#F5F8FC]",
                    ].join(" ")
                  : hasUnsavedChanges
                  ? "border-amber-300 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300"
                  : "bg-card hover:bg-accent text-card-foreground hover:text-accent-foreground border-border"
              }
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Report{hasUnsavedChanges ? " *" : ""}
                </>
              )}
            </Button>
          )}

          {/* {canShare && (
            <Button
              onClick={handleShare}
              variant="outline"
              size="lg"
              disabled={isGenerating || isSaving}
              className="bg-card hover:bg-accent text-card-foreground hover:text-accent-foreground border-border"
            >
              <Share2 className="w-4 h-4" />
              Share Report
            </Button>
          )} */}

          {canDownload && (
            <Button
              onClick={onDownload}
              variant="default"
              size={isNewReportPage ? "default" : "lg"}
              disabled={isGenerating || isSaving}
              className={
                isNewReportPage
                  ? "h-11 rounded-full px-6 text-sm font-semibold bg-[#0B69C8] hover:bg-[#0855A1] text-white shadow-[0_4px_16px_rgba(11,105,200,0.25)] border-0"
                  : "bg-[#0074C7] hover:bg-[#0056a3] text-white border-2 outline-none border-none"
              }
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Downloading PDF...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Print/Save
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Share Popup Card */}
      {showSharePopup && canShare && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-[700px] max-w-[90vw] mx-4 bg-card shadow-2xl border-2 border-blue-200 dark:border-blue-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-foreground">
                  Share Report
                </h3>
                <Button variant="ghost" size="icon" onClick={closeSharePopup}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Access Control Section */}
              <div className="mb-6">
                <Label className="text-sm font-medium text-foreground mb-3 block">
                  Who has access
                </Label>
                <RadioGroup
                  value={shareMode}
                  onValueChange={(value: "restricted" | "public") =>
                    setShareMode(value)
                  }
                >
                  <div className="flex items-center space-x-2 mb-2">
                    <RadioGroupItem value="restricted" id="restricted" />
                    <Label
                      htmlFor="restricted"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">
                        Restricted - Only people you invite
                      </span>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="public" id="public" />
                    <Label
                      htmlFor="public"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">
                        Public - Anyone with the link can view
                      </span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Success Message for Public Reports */}
              {(reportMadePublic || isPublic) && (
                <div className="mb-6">
                  <Alert className="border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
                    <Globe className="h-4 w-4 text-green-600 dark:text-green-400" />
                    <AlertDescription className="text-green-800 dark:text-green-300">
                      <strong>Success!</strong> Your report is now public.
                      Anyone with the link can view it without signing in.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* User Management Section - Only show for restricted mode */}
              {shareMode === "restricted" && (
                <div className="mb-6">
                  <Label className="text-sm font-medium text-foreground mb-3 block">
                    Invite people
                  </Label>
                  <div className="space-y-4">
                    {invitedUsers.map((user, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center gap-3">
                          <Input
                            type="email"
                            placeholder="Enter email address"
                            value={user.email}
                            onChange={(e) =>
                              updateUser(index, "email", e.target.value)
                            }
                            className={`flex-1 ${
                              validateEmail(user.email)
                                ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                                : ""
                            }`}
                          />
                          <Select
                            value={user.permission}
                            onValueChange={(value) =>
                              updateUser(index, "permission", value)
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="viewer">
                                <div className="flex items-center gap-2">
                                  <Eye className="w-4 h-4" />
                                  Viewer
                                </div>
                              </SelectItem>
                              <SelectItem value="editor">
                                <div className="flex items-center gap-2">
                                  <Edit className="w-4 h-4" />
                                  Editor
                                </div>
                              </SelectItem>
                              <SelectItem value="owner">
                                <div className="flex items-center gap-2">
                                  <Crown className="w-4 h-4" />
                                  Owner
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          {invitedUsers.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => removeUser(index)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                        {validateEmail(user.email) && (
                          <div className="flex items-center gap-1 text-red-600 dark:text-red-400 text-xs">
                            <AlertCircle className="w-3 h-3" />
                            <span>{validateEmail(user.email)}</span>
                          </div>
                        )}
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={addUser}>
                      <Mail className="w-4 h-4" />
                      Add another person
                    </Button>
                  </div>
                </div>
              )}

              {/* Link Section */}
              <div className="mb-6">
                {/* Debug info for copy button visibility */}
                {/* {shareMode === 'public' && (
                  <div className="text-xs text-muted-foreground mb-2">
                    Debug: shareMode={shareMode}, reportMadePublic={reportMadePublic.toString()}, 
                    isPublic={isPublic.toString()}, publicKey={publicKey || 'none'}, 
                    localPublicKey={localPublicKey || 'none'}, newPublicKeyRef={newPublicKeyRef.current || 'none'}
                  </div>
                )} */}

                {(reportMadePublic || isPublic || !!effectivePublicKey) &&
                  effectivePublicKey && (
                    <Button
                      onClick={generatePublicLink}
                      variant={copied ? "default" : "outline"}
                      size="lg"
                      className="min-w-[200px]"
                    >
                      {copied ? (
                        <>
                          <Check className="w-5 h-5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-5 h-5" />
                          Copy Public Link
                        </>
                      )}
                    </Button>
                  )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3">
                {shareMode === "public" && (reportMadePublic || isPublic) ? (
                  <Button onClick={closeSharePopup} variant="default">
                    Done
                  </Button>
                ) : (
                  <>
                    <Button onClick={closeSharePopup} variant="outline">
                      Cancel
                    </Button>

                    {shareMode === "restricted" ? (
                      <Button
                        onClick={handleSendInvites}
                        disabled={isSendingInvites}
                        variant="default"
                      >
                        {isSendingInvites ? (
                          <>
                            <Loader2 className="w-4 h-4" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Mail className="w-4 h-4" />
                            Send Invites
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleMakePublic}
                        disabled={isSendingInvites}
                        variant="default"
                      >
                        {isSendingInvites ? (
                          <>
                            <Loader2 className="w-4 h-4" />
                            Making Public...
                          </>
                        ) : (
                          <>
                            <Globe className="w-4 h-4" />
                            Make Public
                          </>
                        )}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
